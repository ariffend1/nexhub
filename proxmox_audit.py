import paramiko
import sys

def audit_vmid_config(host, username, password, vmid):
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        client.connect(host, username=username, password=password, timeout=10)
        print(f"--- Proxmox Config Audit: {host} (VM {vmid}) ---")
        
        stdin, stdout, stderr = client.exec_command(f"cat /etc/pve/qemu-server/{vmid}.conf")
        print(stdout.read().decode().strip())
        
        client.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    audit_vmid_config("192.168.5.110", "root", "ciptatama", "203")
