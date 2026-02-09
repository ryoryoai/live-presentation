"""Register the lyrics video song into the live-presentation system."""
import sqlite3
import json
import uuid
import shutil
import os
from datetime import datetime

APPDATA = os.environ['APPDATA']
USERDATA = os.path.join(APPDATA, 'live-presentation')
DB_PATH = os.path.join(USERDATA, 'live-presentation.db')
VIDEOS_DIR = os.path.join(USERDATA, 'videos')
AUDIO_DIR = os.path.join(USERDATA, 'audio')

# Source files
VIDEO_SRC = r'F:\projects\lyrics-video\output\03_0.5x_1080p.mp4'
AUDIO_SRC = r'F:\projects\lyrics-video\input\song.mp3'
LYRICS_SRC = r'F:\projects\lyrics-video\input\lyrics.txt'

# 1. Copy video
video_id = str(uuid.uuid4())
video_dest = os.path.join(VIDEOS_DIR, f'{video_id}.mp4')
shutil.copy2(VIDEO_SRC, video_dest)
print(f'Video copied to: {video_dest}')

# 2. Copy audio
audio_id = str(uuid.uuid4())
audio_dest = os.path.join(AUDIO_DIR, f'{audio_id}.mp3')
shutil.copy2(AUDIO_SRC, audio_dest)
print(f'Audio copied to: {audio_dest}')

# 3. Parse lyrics (one line = one verse, skip empty lines)
with open(LYRICS_SRC, 'r', encoding='utf-8') as f:
    lines = [l.strip() for l in f.readlines() if l.strip()]
print(f'Parsed {len(lines)} lyrics lines')

verses = [{'type': 'verse', 'label': f'V{i+1}', 'lines': [line]} for i, line in enumerate(lines)]

# 4. Insert into database
conn = sqlite3.connect(DB_PATH)
cur = conn.cursor()
now = datetime.now().isoformat()

song_id = str(uuid.uuid4())
cur.execute(
    'INSERT INTO songs (id, title, author, copyright, ccli_number, verses, default_background, video_path, video_thumbnail_path) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    (song_id, '構想は神様', '', '', '', json.dumps(verses, ensure_ascii=False), '#000000', video_dest, None)
)
print(f'Song created: {song_id}')

# 5. Video meta
cur.execute(
    'INSERT INTO videos (id, file_name, file_path, original_name, file_size, duration, width, height, thumbnail_path, mime_type, source_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    (video_id, f'{video_id}.mp4', video_dest, '03_0.5x_1080p.mp4', os.path.getsize(video_dest), 0, 0, 0, '', 'video/mp4', 'local')
)
print('Video meta inserted')

# 6. Create service
service_id = str(uuid.uuid4())
song_item = {
    'id': str(uuid.uuid4()),
    'type': 'song',
    'title': '構想は神様',
    'songId': song_id,
    'selectedVerses': [v['label'] for v in verses],
    'audioPath': audio_dest,
    'timingData': []
}
cur.execute(
    'INSERT INTO services (id, name, date, items) VALUES (?, ?, ?, ?)',
    (service_id, '構想は神様 - Lyrics Video', datetime.now().strftime('%Y-%m-%d'), json.dumps([song_item], ensure_ascii=False))
)
print(f'Service created: {service_id}')

conn.commit()
conn.close()

print(f'\nDone!')
print(f'Song ID: {song_id}')
print(f'Service ID: {service_id}')
print(f'Audio: {audio_dest}')
print(f'Video: {video_dest}')
print(f'\nReload the app to see the changes.')
