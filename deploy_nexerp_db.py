import paramiko
import sys

def deploy_nexerp_db(host, username, password):
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        client.connect(host, username=username, password=password, timeout=10)
        print(f"--- Deploying NexERP DB on {host} ---")
        
        compose_content = """
services:
  nexerp-db:
    image: postgres:16-alpine
    container_name: nexerp-db
    restart: always
    environment:
      POSTGRES_USER: it
      POSTGRES_PASSWORD: ciptatama
      POSTGRES_DB: nexerp_db
    ports:
      - "5434:5432"
    volumes:
      - ./postgres_data:/var/lib/postgresql/data
"""
        # Tulis file docker-compose.yml
        print("Writing docker-compose.yml...")
        sftp = client.open_sftp()
        with sftp.file("/data/nexerp/docker-compose.yml", "w") as f:
            f.write(compose_content.strip())
        sftp.close()
        
        # Jalankan docker compose
        print("Starting nexerp-db container...")
        stdin, stdout, stderr = client.exec_command("cd /data/nexerp && docker compose up -d")
        print(stdout.read().decode())
        print(stderr.read().decode())
        
        print("\n--- Current Containers ---")
        stdin, stdout, stderr = client.exec_command("docker ps --format 'table {{.Names}}\t{{.Ports}}\t{{.Status}}'")
        print(stdout.read().decode().strip())
        
        client.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    deploy_nexerp_db("192.168.5.19", "it", "ciptatama")
