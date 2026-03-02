import os

def peek_file(filepath):
    try:
        size = os.path.getsize(filepath)
        print(f"File: {filepath}")
        print(f"Size: {size} bytes")
        
        with open(filepath, 'rb') as f:
            head = f.read(100)
            print(f"Header (hex): {head.hex(' ')}")
            print(f"Header (text): {repr(head)}")
            
            if size > 1000:
                f.seek(size - 100)
                tail = f.read(100)
                print(f"Tail (hex): {tail.hex(' ')}")
                
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    peek_file(r"\\192.168.5.109\e\prg\KCS.BAT")
