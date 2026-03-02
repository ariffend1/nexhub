import re

def extract_strings(filepath, min_len=4):
    try:
        with open(filepath, 'rb') as f:
            content = f.read()
            # Find ASCII strings
            strings = re.findall(b'[\\x20-\\x7E]{' + bytes(str(min_len), 'utf-8') + b',}', content)
            
            # Look for okit specifically
            okit_matches = [s for s in strings if b'okit' in s.lower()]
            if okit_matches:
                print(f"--- Found 'okit' related strings in {filepath} ---")
                for m in okit_matches:
                    print(m.decode('ascii', errors='ignore'))
            else:
                print(f"No 'okit' found in strings of {filepath}")
                
            # Print first 20 strings to get a feel
            print("\n--- First 20 strings ---")
            for s in strings[:20]:
                print(s.decode('ascii', errors='ignore'))

    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    extract_strings(r"\\192.168.5.109\e\prg\KCS.BAT")
