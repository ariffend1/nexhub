import paramiko
import sys
import time

def run_ssh_commands(host, username, password, commands):
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        client.connect(host, username=username, password=password, timeout=10)
        print(f"Connected to {host}")
        
        for cmd in commands:
            print(f"Executing: {cmd}")
            stdin, stdout, stderr = client.exec_command(cmd)
            
            # Stream output
            while not stdout.channel.exit_status_ready():
                if stdout.channel.recv_ready():
                    print(stdout.channel.recv(1024).decode('utf-8', errors='ignore'), end="")
                if stderr.channel.recv_ready():
                    print(stderr.channel.recv(1024).decode('utf-8', errors='ignore'), end="")
                time.sleep(0.1)
            
            # Print remaining output
            print(stdout.read().decode('utf-8', errors='ignore'), end="")
            print(stderr.read().decode('utf-8', errors='ignore'), end="")
            
            exit_status = stdout.channel.recv_exit_status()
            if exit_status != 0:
                print(f"Command failed with exit status {exit_status}")
                # return False # Continue or stop? Let's stop on critical failures.
        
        client.close()
        return True
    except Exception as e:
        print(f"SSH Error: {e}")
        return False

host = "192.168.5.19"
username = "it"
password = "ciptatama"

commands = [
    "mkdir -p ~/nexhub-deploy",
    "tar -xzf ~/nexhub-vps.tar.gz -C ~/nexhub-deploy",
    "cd ~/nexhub-deploy && ls -la",
    "docker --version",
    "docker compose version",
    "cd ~/nexhub-deploy && docker compose up -d --build"
]

if run_ssh_commands(host, username, password, commands):
    print("\n--- DEPLOYMENT SCRIPT COMPLETED ---")
    sys.exit(0)
else:
    print("\n--- DEPLOYMENT SCRIPT FAILED ---")
    sys.exit(1)
