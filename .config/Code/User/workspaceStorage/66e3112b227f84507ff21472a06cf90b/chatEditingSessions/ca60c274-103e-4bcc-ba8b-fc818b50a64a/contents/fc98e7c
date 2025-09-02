import json

# Read the original file
with open('sample-data/metaData.sample.json', 'r') as file:
    content = file.read().strip()
    if not content.endswith(']'):
        content += ']'
    data = json.loads(content)

# Write back properly formatted JSON
with open('sample-data/metaData.sample.json', 'w') as file:
    json.dump(data, file, indent=2)
