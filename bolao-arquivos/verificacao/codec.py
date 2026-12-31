"""Leva jogos da Mega entre o projeto e o PC em texto curto, sempre conferido por sha256."""
import base64, hashlib, math
C=math.comb
def norm(js):
    js=sorted({tuple(sorted(map(int,j))) for j in js})
    for j in js:
        if len(j)!=6 or len(set(j))!=6 or j[0]<1 or j[-1]>60: raise ValueError(f'jogo invalido {j}')
    return js
def sha(js): return hashlib.sha256(''.join('%02d'*6%j for j in norm(js)).encode()).hexdigest()
def codifica(js):
    js=norm(js); E=sorted({d for j in js for d in j}); pos={d:i for i,d in enumerate(E)}
    r=sorted(sum(C(pos[d],k+1) for k,d in enumerate(j)) for j in js); dl=[b-a-1 for a,b in zip([-1]+r,r)]
    k=max(0,int(math.log2(max(1,sum(dl)/len(dl))))); s=''.join('1'*(x>>k)+'0'+(format(x&((1<<k)-1),f'0{k}b') if k else '') for x in dl)
    s+='1'*(-len(s)%8); z=base64.b64encode(int(s,2).to_bytes(len(s)//8,'big')).decode()
    return {'E':E,'k':k,'n':len(js),'sha':sha(js),'z':z}
def decodifica(p):
    b=''.join(format(x,'08b') for x in base64.b64decode(''.join(p['z'].split()))); i=0; r=-1; js=[]; E,k=p['E'],p['k']
    for _ in range(p['n']):
        q=0
        while b[i]=='1': q+=1; i+=1
        i+=1; r+=(q<<k)+(int(b[i:i+k],2) if k else 0)+1; i+=k
        t=r; j=[]
        for m in range(6,0,-1):
            a=m-1
            while C(a+1,m)<=t: a+=1
            j.append(E[a]); t-=C(a,m)
        js.append(tuple(sorted(j)))
    if len(norm(js))!=p['n'] or sha(js)!=p['sha']: raise ValueError('NAO CONFERE')
    return norm(js)
