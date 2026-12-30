// All positions are CSS pixels. The canonical battle state is independent of
// this crowd solver so that different render rates cannot change an outcome.
namespace {
constexpr int capacity=12288, buckets=8192, groups=5;
struct Sprite {
 float x,y,w,h,u,v,du,dv,kind,alpha,phase,id;
};
struct Body { float x,y,vx,vy; unsigned stamp; };
Sprite input[capacity], output[capacity];
Body bodies[16384];
int heads[buckets], next[capacity], counts[groups], cursor[groups];
unsigned frame=1;
inline float absf(float v){return __builtin_fabsf(v);}
inline float cap(float v,float m){return v < -m ? -m : v > m ? m : v;}
inline int hash(int x,int y){return ((unsigned(x)*73856093u)^(unsigned(y)*19349663u))&(buckets-1);}
inline int layer(float k){return k<0?0:k==0?4:k<=2?1:k==3?2:3;}
}
#define API(name) extern "C" __attribute__((export_name(#name)))
API(source) Sprite* source(){return input;}
API(sorted) Sprite* sorted(){return output;}
API(sizes) int* sizes(){return counts;}
API(reset) void reset(){frame+=2;}
API(solve) void solve(int n,float dt,float cell){
 if(n>capacity||n<0||cell<1)return;
 ++frame;
 for(int i=0;i<buckets;i++) heads[i]=-1;
 for(int g=0;g<groups;g++)counts[g]=0;
 const float inv=1/cell;
 dt=cap(dt,1.f/30);
 for(int i=0;i<n;i++){
  const Sprite& p=input[i]; counts[layer(p.kind)]++;
  if(p.id<0)continue;
  int k=hash(int((p.x+.5f*p.w)*inv),int((p.y+.75f*p.h)*inv));
  next[i]=heads[k];heads[k]=i;
 }
 int start=0;
 for(int g=0;g<groups;g++){cursor[g]=start;start+=counts[g];}
 for(int i=0;i<n;i++){
  const Sprite& p=input[i]; Sprite& r=output[cursor[layer(p.kind)]++];
  r=p;
  if(p.id<0||p.id>=16384)continue;
  const float x=p.x+.5f*p.w, y=p.y+.75f*p.h;
  float ax=0,ay=0;
  int cx=int(x*inv),cy=int(y*inv);
  for(int a=cx-1;a<=cx+1;a++) for(int b=cy-1;b<=cy+1;b++){
   int budget=24;
   for(int j=heads[hash(a,b)];j>=0&&budget--;j=next[j]){
    if(i==j)continue;
    const Sprite& q=input[j];
    float dx=x-(q.x+.5f*q.w),dy=1.6f*(y-(q.y+.75f*q.h));
    float radius=.34f*(p.w+q.w), d2=dx*dx+dy*dy;
    if(d2>=radius*radius||d2<.001f)continue;
    float f=radius/__builtin_sqrtf(d2)-1;
    ax+=dx*f;ay+=dy*f;
   }
  }
  auto& s=bodies[int(p.id)];
  if(s.stamp+1!=frame)s={0,0,0,0,0};
  s.stamp=frame;
  // Damped spring back to formation with limited local separation.
  const float limit=.21f*p.w,drag=1/(1+26*dt);
  s.vx=(s.vx+dt*220*(cap(ax*.55f,limit)-s.x))*drag;
  s.vy=(s.vy+dt*220*(cap(ay*.35f,limit)-s.y))*drag;
  s.x=cap(s.x+s.vx*dt,limit);s.y=cap(s.y+s.vy*dt,limit);
  r.x+=s.x;r.y+=s.y;
 }
}
