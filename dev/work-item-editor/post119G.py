# 119G：「點一個面」的草稿名稱也用「室內面／外側面」（教學拍攝發現：點左牆時草稿寫「右面」，其他地方寫「室內面」）
# 做法：牆的 solid 沒帶房間中心 rc 時，dtFaceName 自己從目前工項算（各呼叫點名稱一致）
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)
R("""  if (s.k === 'site' && s.rc && m !== 1 && Array.isArray(s.pos) && Math.abs(s.rc[m] - s.pos[m]) > 1) return""",
  """  if (s.k === 'site' && s.room && !s.rc && typeof getCurrentItem === 'function') { const it = getCurrentItem(), rm = ((it && it.site) || []).filter(x => x.room && Array.isArray(x.pos) && Array.isArray(x.size)); if (rm.length) s = { ...s, rc: [0, 1, 2].map(a => (Math.min(...rm.map(x => x.pos[a] - x.size[a] / 2)) + Math.max(...rm.map(x => x.pos[a] + x.size[a] / 2))) / 2) }; }
  if (s.k === 'site' && s.rc && m !== 1 && Array.isArray(s.pos) && Math.abs(s.rc[m] - s.pos[m]) > 1) return""")
open(p, 'w', encoding='utf-8').write(s)
print('post119G ok')
