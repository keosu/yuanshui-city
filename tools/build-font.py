# 毛笔字体子集：只收界面标题、地名、校名用到的字。python -I tools/build-font.py
import json, re, os, sys
from fontTools import subset
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(R, p), encoding='utf8').read()
t = ''.join(re.findall(r"\b[PX]\('\w+', '([^']+)'", rd('src/world/places.js')))
t += ''.join(s.get('n') or '' for s in json.loads(rd('public/map/map.json'))['schools'])
t += ''.join(re.findall(r"name: '([^']+)'", rd('src/game/missions.js') + rd('src/game/music.js') + rd('src/game/cars.js') + rd('src/game/heroes.js') + rd('src/game/photo.js')))
t += ''.join(re.findall(r"\['\w+', '([^']+)', '", rd('src/game/traps.js'))) + '测速打卡成功照片没有打上卡相册测速榜'
t += ''.join(re.findall(r"\br\('\w+', '([^']+)'", rd('src/game/missions.js'))) + ''.join(re.findall(r"WORD = \{(.+?)\};", rd('src/ui/ride.js')))
t += '打卡点测速点任务点风格青绿夜色素色关闭'
t += ''.join(re.findall(r"\['\w+', '([^']+)', '\w+'", rd('src/ui/touch.js'))) + '把手机横过来玩' + ''.join(re.findall(r"\['([^']+)', '", rd('src/ui/help.js')))
t += '开始继续游戏任务车库地图电台设置操作返回沅水之城常德完成失败新纪录已放弃超时了北点击任意处请稍候收音机关闭闲逛0123456789:' + ''.join(re.findall(r'data-brush>([^<]+)<', rd('index.html')))
u = sorted({ord(c) for c in t if ord(c) > 32})
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern']; o.name_IDs = ['*']
f = subset.load_font(os.path.join(R, 'data/raw/font/MaShanZheng-Regular.ttf'), o)
miss = [chr(c) for c in u if c not in f.getBestCmap()]
if miss: print('字体里没有：', ''.join(miss))
s = subset.Subsetter(o); s.populate(unicodes=u); s.subset(f)
p = os.path.join(R, 'src/ui/brush.woff2'); subset.save_font(f, p, o); print(len(u), '字', os.path.getsize(p) // 1024, 'KB')
