def fix_file(filepath):
    with open(filepath, 'rb') as f:
        lines = f.readlines()
    
    # Convert bytes to strings and strip whitespace
    lines = [line.decode('utf-8', errors='replace').strip() for line in lines]
    
    # Filter out empty lines
    lines = [line for line in lines if line]
    
    # Make sure the first line contains '['
    if not lines[0].startswith('['):
        lines.insert(0, '[')
    
    # Make sure we have commas between objects
    for i in range(len(lines)-1):
        if lines[i].endswith('}') and lines[i+1].startswith('{'):
            lines[i] = lines[i] + ','
    
    # Make sure the last line ends with ']'
    if not lines[-1].endswith(']'):
        if lines[-1].endswith(','):
            lines[-1] = lines[-1][:-1]
        if lines[-1].endswith('}'):
            lines[-1] = lines[-1] + ']'
        else:
            lines.append(']')
    
    # Write the fixed content back
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))

try:
    fix_file('sample-data/metaData.sample.json')
    print("File fixed successfully")
except Exception as e:
    print(f"Error: {str(e)}")
