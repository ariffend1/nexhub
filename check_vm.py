import paramiko
import sys

def pci_rescan_and_dmesg(host, username, password):
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        client.connect(host, username=username, password=password, timeout=10)
        print(f"--- PCI Rescan: {host} ---")
        
        # PCI Rescan
        rescan_cmd = "echo 1 | sudo -S tee /sys/bus/pci/rescan"
        client.exec_command(f"echo '{password}' | {rescan_cmd}")
        
        print("\n--- Checking dmesg for disk/scsi logs (last 20 lines) ---")
        stdin, stdout, stderr = client.exec_command("dmesg | grep -E 'sd|vd|nvme|scsi|disk' | tail -n 20")
        print(stdout.read().decode('utf-8').strip())
        
        print("\n--- Checking for all /dev nodes (ls /dev/[sv][dk]*) ---")
        stdin, stdout, stderr = client.exec_command("ls -l /dev/sd* /dev/vd* /dev/nvme*")
        print(stdout.read().decode('utf-8').strip())
        
        print("\n--- Final Check with lshw (disk section) ---")
        stdin, stdout, stderr = client.exec_command(f"echo '{password}' | sudo -S lshw -C disk")
        print(stdout.read().decode('utf-8').strip())
        
        client.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    pci_rescan_and_dmesg("192.168.5.19", "it", "ciptatama")
