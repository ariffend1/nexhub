import paramiko
import sys

def setup_disk(host, username, password):
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        client.connect(host, username=username, password=password, timeout=10)
        print(f"--- Setting up Disk /dev/sdb on {host} ---")
        
        # 1. Cek apakah sudah ada filesystem (untuk keamanan)
        stdin, stdout, stderr = client.exec_command("sudo -S blkid /dev/sdb")
        stdin.write(password + '\n')
        stdin.flush()
        output = stdout.read().decode().strip()
        
        if output:
            print(f"Disk already has a filesystem: {output}. Aborting for safety.")
            return
        
        # 2. Format disk menjadi ext4
        print("Formatting /dev/sdb to ext4...")
        stdin, stdout, stderr = client.exec_command("sudo -S mkfs.ext4 /dev/sdb")
        stdin.write(password + '\n')
        stdin.flush()
        print(stdout.read().decode())
        
        # 3. Buat folder mount point /data
        print("Creating mount point /data...")
        client.exec_command(f"echo '{password}' | sudo -S mkdir -p /data")
        
        # 4. Mount disk
        print("Mounting /dev/sdb to /data...")
        client.exec_command(f"echo '{password}' | sudo -S mount /dev/sdb /data")
        
        # 5. Beri izin ke user 'it'
        client.exec_command(f"echo '{password}' | sudo -S chown it:it /data")
        
        # 6. Tambahkan ke /etc/fstab agar permanent
        print("Getting UUID...")
        stdin, stdout, stderr = client.exec_command("sudo -S blkid -s UUID -o value /dev/sdb")
        stdin.write(password + '\n')
        stdin.flush()
        uuid = stdout.read().decode().strip()
        
        if uuid:
            fstab_line = f"UUID={uuid} /data ext4 defaults 0 2"
            print(f"Adding to /etc/fstab: {fstab_line}")
            # Cek dulu apakah UUID sudah ada di fstab
            stdin, stdout, stderr = client.exec_command(f"grep '{uuid}' /etc/fstab")
            if not stdout.read().decode().strip():
                client.exec_command(f"echo '{password}' | sudo -S sh -c \"echo '{fstab_line}' >> /etc/fstab\"")
                print("Added successfully.")
            else:
                print("Already in /etc/fstab.")
        
        print("\n--- Final Disk Status ---")
        stdin, stdout, stderr = client.exec_command("df -h /data")
        print(stdout.read().decode().strip())
        
        client.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    setup_disk("192.168.5.19", "it", "ciptatama")
