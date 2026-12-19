# 119F：房間的牆，朝房間中心那面叫「室內面」、另一面「外側面」（原本照世界方向叫「房間・左牆・右面」，師傅看不懂）
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)
R("""  (item.site || []).forEach(x => { if (visKeys ? ok('site', x.id) : !x.hide) L.push(dtSolidOf('site', x)); });
  return L;
}""", """  (item.site || []).forEach(x => { if (visKeys ? ok('site', x.id) : !x.hide) L.push(dtSolidOf('site', x)); });
  const rm = (item.site || []).filter(x => x.room && Array.isArray(x.pos) && Array.isArray(x.size));
  if (rm.length) { const lo = [0, 1, 2].map(a => Math.min(...rm.map(x => x.pos[a] - x.size[a] / 2))), hi = [0, 1, 2].map(a => Math.max(...rm.map(x => x.pos[a] + x.size[a] / 2))), rc = lo.map((v, a) => (v + hi[a]) / 2); L.forEach(o => { if (o.k === 'site' && o.room) o.rc = rc; }); }
  return L;
}""")
R("""  return [['右面', '左面'], ['頂面', '底面'], ['前面', '後面']][m][w[m] > 0 ? 0 : 1];
}""", """  if (s.k === 'site' && s.rc && m !== 1 && Array.isArray(s.pos) && Math.abs(s.rc[m] - s.pos[m]) > 1) return (s.rc[m] - s.pos[m]) * w[m] > 0 ? '室內面' : '外側面';
  return [['右面', '左面'], ['頂面', '底面'], ['前面', '後面']][m][w[m] > 0 ? 0 : 1];
}""")
open(p, 'w', encoding='utf-8').write(s)
print('post119F ok')
