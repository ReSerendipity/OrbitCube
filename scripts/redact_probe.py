import io, json

p = 'evidence/probe.json'
d = json.load(io.open(p, encoding='utf-8'))
d['format']['filename'] = '<LOCAL_SOURCE_VIDEO_PATH>'
d['format']['_redaction'] = 'filename redacted per governance (no local absolute paths in repo); all other fields byte-preserved from ffprobe output'
io.open(p, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=4) + '\n')
print('ok')
