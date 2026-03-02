def read_head(filepath, size=10000):
    try:
        with open(filepath, 'rb') as f:
            content = f.read(size)
            print(f"--- First {size} bytes of {filepath} ---")
            # Try to decode as much as possible to text, replacing others
            text = content.decode('ascii', errors='replace')
            print(text)
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    read_head(r"\\192.168.5.109\e\prg\KCS.BAT")
