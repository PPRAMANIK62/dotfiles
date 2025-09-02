import json
import codecs

def fix_json_file(filepath):
    # Try different encodings
    encodings = ['utf-8', 'utf-16', 'utf-32', 'latin1', 'ascii']
    content = None
    
    for encoding in encodings:
        try:
            with codecs.open(filepath, 'r', encoding=encoding) as file:
                content = file.read().strip()
                break
        except UnicodeDecodeError:
            continue
    
    if content is None:
        raise Exception("Could not decode file with any encoding")
    
    # Make sure it starts with [ and ends with ]
    if not content.startswith('['):
        content = '[' + content
    if not content.endswith(']'):
        content = content.rstrip(',') + ']'
    
    # Fix missing commas between objects
    content = content.replace('}\n{', '},\n{')
    content = content.replace('} {', '}, {')
    
    # Remove any trailing commas before ]
    content = content.replace(',]', ']')
    
    # Parse and format JSON
    data = json.loads(content)
    
    # Write back properly formatted JSON
    with open(filepath, 'w', encoding='utf-8') as file:
        json.dump(data, file, indent=2, ensure_ascii=False)

# Fix the file
fix_json_file('sample-data/metaData.sample.json')
