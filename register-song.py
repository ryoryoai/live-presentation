"""Register '構想は神様' song, video, audio, and service into SQLite DB."""
import sqlite3
import uuid
import json
import os
from datetime import datetime

USER_DATA = os.path.join(os.environ['APPDATA'], 'live-presentation')
DB_PATH = os.path.join(USER_DATA, 'live-presentation.db')

# Already-copied file paths
VIDEO_FILE_PATH = os.path.join(USER_DATA, 'videos', '806e7cc9-bb4d-4014-b9d3-ecbb938c259a.mp4')
AUDIO_FILE_PATH = os.path.join(USER_DATA, 'audio', 'ca10d10c-a303-4df2-8f5f-b7626240e829.mp3')
VIDEO_ID = '806e7cc9-bb4d-4014-b9d3-ecbb938c259a'

# Verify files exist
assert os.path.exists(VIDEO_FILE_PATH), f"Video not found: {VIDEO_FILE_PATH}"
assert os.path.exists(AUDIO_FILE_PATH), f"Audio not found: {AUDIO_FILE_PATH}"
video_size = os.path.getsize(VIDEO_FILE_PATH)

# Lyrics: 25 lines in 3 blocks
LYRICS = """こうそうはかみさま
かんどうはせいれいさま
ほごはみこせいれいさま
われらはてとあしだ
みこころのちをしりぞくだろうか
いわくずれてもかわりはしない
ごてんろっき ふくつのじっせんだ
みことともに ついになしとげた
うつくしく しんぴてき ゆうだいだ
せいち かみさま
しぜんせいでん

こうそうはかみさま
かんどうはせいれいさま
ほごはみこせいれいさま
われらはてとあしだ
みこころのちをしりぞくだろうか
いわくずれてもかわりはしない
ごてんろっき ふくつのじっせんだ
みことともに ついになしとげた
うつくしく しんぴてき ゆうだいだ
せいち かみさま
しぜんせいでん

うぉるみょんどん
さんみのしぜんきゅうでん"""

lines = [l for l in LYRICS.strip().split('\n') if l.strip()]
verses = [{"type": "verse", "label": f"V{i+1}", "lines": [line]} for i, line in enumerate(lines)]
print(f"Parsed {len(verses)} verses")

# IDs
song_id = str(uuid.uuid4())
service_id = str(uuid.uuid4())
service_item_id = str(uuid.uuid4())
now = datetime.now().isoformat()
today = datetime.now().strftime('%Y-%m-%d')

conn = sqlite3.connect(DB_PATH)
cur = conn.cursor()

# 1. Insert video metadata
cur.execute("""
  INSERT INTO videos (id, file_name, file_path, original_name, file_size, duration, width, height, thumbnail_path, mime_type, source_type, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
""", (VIDEO_ID, f"{VIDEO_ID}.mp4", VIDEO_FILE_PATH, '03_0.5x_1080p.mp4', video_size, 0, 0, 0, '', 'video/mp4', 'local', now))
print(f"Video meta inserted: {VIDEO_ID}")

# 2. Insert song (with video_path for background)
cur.execute("""
  INSERT INTO songs (id, title, author, copyright, ccli_number, verses, default_background, video_path, video_thumbnail_path)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
""", (song_id, '構想は神様', '', '', '', json.dumps(verses, ensure_ascii=False), '#000000', VIDEO_FILE_PATH, None))
print(f"Song inserted: {song_id} - 構想は神様")

# 3. Insert service with song item
service_item = {
    "id": service_item_id,
    "type": "song",
    "title": "構想は神様",
    "songId": song_id,
    "selectedVerses": [v["label"] for v in verses],
    "audioPath": AUDIO_FILE_PATH,
    "timingData": []
}
cur.execute("""
  INSERT INTO services (id, name, date, items)
  VALUES (?, ?, ?, ?)
""", (service_id, '構想は神様 - Lyrics Video', today, json.dumps([service_item], ensure_ascii=False)))
print(f"Service inserted: {service_id} - 構想は神様 - Lyrics Video")

conn.commit()
conn.close()

print(f"\nDone!")
print(f"  Song ID: {song_id}")
print(f"  Service ID: {service_id}")
print(f"  Video path: {VIDEO_FILE_PATH}")
print(f"  Audio path: {AUDIO_FILE_PATH}")
print(f"  Verses: {len(verses)} lines")
