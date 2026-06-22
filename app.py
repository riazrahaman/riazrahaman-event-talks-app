import os
import re
import time
import requests
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request
import html as html_lib

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache
cache = {
    'data': None,
    'last_fetched': 0
}
CACHE_DURATION = 300  # 5 minutes cache

def strip_html_tags(html_content):
    if not html_content:
        return ""
    # Convert <a href="url">text</a> to "text (url)" for readable text/tweets
    html_content = re.sub(r'<a\s+[^>]*href="([^"]+)"[^>]*>(.*?)</a>', r'\2 (\1)', html_content)
    # Convert <code>text</code> to `text`
    html_content = re.sub(r'<code>(.*?)</code>', r'`\1`', html_content)
    # Strip remaining HTML tags
    text = re.sub(r'<[^>]+>', '', html_content)
    # Unescape HTML entities
    text = html_lib.unescape(text)
    # Clean up whitespace
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def parse_feed_xml(xml_data):
    try:
        root = ET.fromstring(xml_data)
    except Exception as e:
        print("XML Parsing Error:", e)
        return []
        
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    entries = root.findall('atom:entry', ns)
    
    parsed_items = []
    
    for entry in entries:
        title_el = entry.find('atom:title', ns)
        updated_el = entry.find('atom:updated', ns)
        id_el = entry.find('atom:id', ns)
        link_el = entry.find('atom:link', ns)
        content_el = entry.find('atom:content', ns)
        
        entry_title = title_el.text if title_el is not None else "Unknown Date"
        entry_updated = updated_el.text if updated_el is not None else ""
        entry_id = id_el.text if id_el is not None else ""
        entry_link = link_el.attrib.get('href', '') if link_el is not None else ""
        content_html = content_el.text if content_el is not None else ""
        
        # Split content by <h3> headers
        parts = re.split(r'<h3>(.*?)</h3>', content_html)
        
        if len(parts) == 1:
            # No <h3> tags, parse whole content as single update
            text_content = strip_html_tags(content_html)
            parsed_items.append({
                'id': entry_id,
                'date': entry_title,
                'timestamp': entry_updated,
                'link': entry_link,
                'type': 'Update',
                'content': content_html,
                'text_content': text_content
            })
        else:
            # Split items
            # parts[0] is empty or text before first <h3>
            # parts[1] is type, parts[2] is HTML content, and so on.
            for i in range(1, len(parts), 2):
                if i + 1 >= len(parts):
                    break
                item_type = parts[i].strip()
                item_content = parts[i+1].strip()
                
                if not item_content:
                    continue
                
                text_content = strip_html_tags(item_content)
                item_id = f"{entry_id}#item-{i//2}"
                
                # Anchor links for specific items
                item_link = entry_link
                
                parsed_items.append({
                    'id': item_id,
                    'date': entry_title,
                    'timestamp': entry_updated,
                    'link': item_link,
                    'type': item_type,
                    'content': item_content,
                    'text_content': text_content
                })
                
    return parsed_items

def fetch_release_notes(force_refresh=False):
    now = time.time()
    if not force_refresh and cache['data'] and (now - cache['last_fetched'] < CACHE_DURATION):
        return cache['data'], cache['last_fetched']
        
    try:
        headers = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'}
        response = requests.get(FEED_URL, headers=headers, timeout=10)
        response.raise_for_status()
        xml_data = response.content
            
        items = parse_feed_xml(xml_data)
        if items:
            cache['data'] = items
            cache['last_fetched'] = now
            return items, now
    except Exception as e:
        print("Error fetching release notes:", e)
        # Fallback to cache if request fails
        if cache['data']:
            return cache['data'], cache['last_fetched']
        raise e
        
    return [], 0

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def api_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        items, last_fetched = fetch_release_notes(force_refresh)
        return jsonify({
            'success': True,
            'items': items,
            'last_fetched': last_fetched,
            'cached': not force_refresh and (time.time() - last_fetched < CACHE_DURATION)
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    # Get port from environment or default to 5001
    port = int(os.environ.get('PORT', 5001))
    app.run(debug=True, host='0.0.0.0', port=port)