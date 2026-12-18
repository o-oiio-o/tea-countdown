#!/usr/bin/env python3
"""扫描音乐目录，生成 music/playlist.json。

用法：在项目根目录执行 python3 生成播放列表.py
本地 python -m http.server 测试时播放器可自动扫描目录，不需要本脚本；
部署到 Cloudflare Pages 前运行一次即可（Pages 不提供目录列表）。
"""
import json
import os
import re
import sys

EXTS = {'.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac', '.opus', '.webm'}
ROOT = os.path.dirname(os.path.abspath(__file__))


def find_music_dir():
    for name in ('music', 'Music'):
        d = os.path.join(ROOT, name)
        if os.path.isdir(d):
            return name, d
    return 'music', os.path.join(ROOT, 'music')


def main():
    dirname, full = find_music_dir()
    if not os.path.isdir(full):
        os.makedirs(full, exist_ok=True)
        print('已创建 music/ 目录，请把音频文件放进去后再运行一次。')
        return
    files = sorted(f for f in os.listdir(full)
                   if os.path.isfile(os.path.join(full, f))
                   and os.path.splitext(f)[1].lower() in EXTS)
    if not files:
        print('未在 music/ 发现音频文件。支持：' + ', '.join(sorted(EXTS)))
        return
    tracks = []
    for f in files:
        title = re.sub(r'[_-]+', ' ', os.path.splitext(f)[0]).strip()
        tracks.append({'title': title, 'src': dirname + '/' + f})
    out = os.path.join(full, 'playlist.json')
    with open(out, 'w', encoding='utf-8') as fp:
        json.dump(tracks, fp, ensure_ascii=False, indent=2)
        fp.write('\n')
    print(f'已生成 {dirname}/playlist.json，共 {len(tracks)} 首：')
    for t in tracks:
        print('  ' + t['title'] + '  ->  ' + t['src'])
    if dirname != 'music':
        print('提示：目录名是大写 ' + dirname + '，部署到 Cloudflare Pages 前建议改成小写 music/，'
              '并同步修改 config/settings.json 中的 player 路径。')


if __name__ == '__main__':
    main()
