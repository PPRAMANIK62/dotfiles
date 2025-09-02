import json

def fix_json_file(filepath):
    # Read the file content
    with open(filepath, 'rb') as file:
        content = file.read().decode('utf-8-sig').strip()
    
    # Make sure it starts with [ and ends with ]
    if not content.startswith('['):
        content = '[' + content
    if not content.endswith(']'):
        content = content.rstrip(',') + ']'
    
    # Remove any trailing commas before ]
    content = content.replace(',]', ']')
    
    # Parse and format JSON
    data = json.loads(content)
    
    # Write back properly formatted JSON
    with open(filepath, 'w', encoding='utf-8') as file:
        json.dump(data, file, indent=2, ensure_ascii=False)

# Fix the file
fix_json_file('sample-data/metaData.sample.json')
