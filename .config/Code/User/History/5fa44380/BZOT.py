import json
import os
import glob

def fix_json_file(file_path):
    try:
        # Try different encodings
        encodings = ['utf-8', 'latin-1', 'utf-16', 'ascii']
        content = None
        
        for encoding in encodings:
            try:
                with open(file_path, 'r', encoding=encoding) as f:
                    content = f.read().strip()
                break  # If successful, break the loop
            except UnicodeDecodeError:
                continue
        
        if content is None:
            raise Exception("Could not decode file with any of the attempted encodings")
        
        # If the content doesn't start and end with brackets, add them
        if not content.startswith('['):
            content = '[' + content
        if not content.endswith(']'):
            content = content + ']'
        
        # Split into lines and process
        lines = content.split('\n')
        formatted_lines = []
        
        for i, line in enumerate(lines):
            line = line.strip()
            if line:  # Skip empty lines
                # Remove any trailing comma
                if line.endswith(','):
                    line = line[:-1]
                
                # Add comma if it's not the last line and not a bracket
                if i < len(lines) - 1 and not line.endswith(']'):
                    line += ','
                
                formatted_lines.append(line)
        
        # Join lines back together
        formatted_content = '\n'.join(formatted_lines)
        
        # Write back to file
        with open(file_path, 'w') as f:
            f.write(formatted_content)
            
        print(f"Successfully formatted {file_path}")
        
    except Exception as e:
        print(f"Error processing {file_path}: {str(e)}")

def main():
    # Find all .json files in the current directory
    json_files = glob.glob('*.json')
    
    if not json_files:
        print("No JSON files found in the current directory")
        return
    
    for json_file in json_files:
        print(f"Processing {json_file}...")
        fix_json_file(json_file)

if __name__ == "__main__":
    main()
