#include <algorithm>
#include <array>
#include <bit>
#include <fstream>
#include <iostream>
#include <numeric>
#include <set>
#include <stdexcept>
#include <tuple>
#include <vector>
using Key=std::tuple<int,long long,int,int>;
struct Case {
 int m,N,full;std::array<std::vector<int>,4> u,proxy;std::vector<int> cost;std::vector<long long> gap,pgap;
 std::array<std::vector<std::vector<int>>,4> envelope,witness;
 Case(int size):m(size),N(1<<m),full(N-1),cost(N),gap(N),pgap(N){}
 void prepare(){
  long long scale=1,pscale=1;
  for(int a=0;a<4;a++){
   proxy[a].assign(N,0);for(int s=1;s<N;s++){int bit=s&-s;proxy[a][s]=proxy[a][s^bit]+u[a][bit];}
   scale=std::lcm(scale,static_cast<long long>(std::max(1,u[a][full])));
   pscale=std::lcm(pscale,static_cast<long long>(std::max(1,proxy[a][full])));
   envelope[a].assign(N,std::vector<int>(m+1));witness[a].assign(N,std::vector<int>(m+1));
   for(int s=0;s<N;s++){
    envelope[a][s][0]=u[a][s];witness[a][s][0]=s;
    for(int k=1;k<=m;k++){
     int best=u[a][s],arg=s;
     for(int bit=1;bit<N;bit<<=1)if(s&bit){int value=envelope[a][s^bit][k-1],residual=witness[a][s^bit][k-1];if(value<best||(value==best&&residual<arg)){best=value;arg=residual;}}
     envelope[a][s][k]=best;witness[a][s][k]=arg;
    }
   }
  }
  for(int s=0;s<N;s++){
   int other=full^s;
   for(int a=0;a<4;a++){
    int k=0;while(envelope[a][s][k]>u[a][other])k++;cost[s]=std::max(cost[s],k);
    gap[s]=std::max(gap[s],std::llabs(u[a][s]-u[a][other])*scale/std::max(1,u[a][full]));
    pgap[s]=std::max(pgap[s],std::llabs(proxy[a][s]-proxy[a][other])*pscale/std::max(1,proxy[a][full]));
   }
  }
  for(int s=0;s<N;s++)cost[s]=std::max(cost[s],cost[full^s]);
 }
 int canonical(int s){return (s&1)?full^s:s;}
 int imbalance(int s){return std::abs(m-2*std::popcount(static_cast<unsigned>(s)));}
 Key key(int s){return {cost[s],gap[s],imbalance(s),s};}
 int choose(int mode){int best=0;for(int s=0;s<N;s+=2){bool improve=mode==0?std::tuple(pgap[s],imbalance(s),s)<std::tuple(pgap[best],imbalance(best),best):mode==1?std::tuple(gap[s],imbalance(s),s)<std::tuple(gap[best],imbalance(best),best):key(s)<key(best);if(improve)best=s;}return best;}
 void certificate(std::ostream& out,int s){
  for(int a=0;a<4;a++)for(int side=0;side<2;side++){
   int bundle=side?full^s:s,other=full^bundle,k=0;while(envelope[a][bundle][k]>u[a][other])k++;
   int residual=witness[a][bundle][k],removed=bundle^residual;
   if((residual&bundle)!=residual||std::popcount(static_cast<unsigned>(removed))>k||u[a][residual]>u[a][other])throw std::runtime_error("bad certificate");
   out << ',' << removed;
  }
 }
};
int main(int argc,char**argv){try{
 if(argc!=4)throw std::runtime_error("usage: runner input results.csv steps.csv");
 std::ifstream input(argv[1]);std::ofstream out(argv[2]),steps(argv[3]);int count;input>>count;
 out<<"case,policy,mask,c,gap_scaled,proxy_gap_scaled,imbalance,moves,lookups";for(int a=0;a<4;a++)for(int side=0;side<2;side++)out<<",remove"<<a<<side;out<<'\n';
 steps<<"case,step,mask,c,gap_scaled,imbalance\n";
 for(int ci=0;ci<count;ci++){
  int id,m;input>>id>>m;Case c(m);for(auto& u:c.u){u.resize(c.N);for(auto& v:u)input>>v;}if(!input)throw std::runtime_error("incomplete input");c.prepare();
  int proxy=c.choose(0),full=c.choose(1),oracle=c.choose(2),repair=proxy,moves=0,lookups=0;
  steps<<id<<",0,"<<repair<<','<<c.cost[repair]<<','<<c.gap[repair]<<','<<c.imbalance(repair)<<'\n';
  for(int step=0;step<2*m;step++){
   std::set<int> neighbors;for(int i=0;i<m;i++){neighbors.insert(c.canonical(repair^(1<<i)));for(int j=i+1;j<m;j++)if(((repair>>i)&1)!=((repair>>j)&1))neighbors.insert(c.canonical(repair^(1<<i)^(1<<j)));}
   int next=repair;for(int s:neighbors){lookups++;if(c.key(s)<c.key(next))next=s;}
   if(next==repair)break;repair=next;moves++;
   steps<<id<<','<<moves<<','<<repair<<','<<c.cost[repair]<<','<<c.gap[repair]<<','<<c.imbalance(repair)<<'\n';
  }
  std::array<int,4> selected={proxy,full,oracle,repair};
  for(int p=0;p<4;p++){int s=selected[p];out<<id<<','<<p<<','<<s<<','<<c.cost[s]<<','<<c.gap[s]<<','<<c.pgap[s]<<','<<c.imbalance(s)<<','<<(p==3?moves:0)<<','<<(p==3?lookups:0);c.certificate(out,s);out<<'\n';}
 }
 std::cout<<"PASS "<<count<<" instances, four policies and exact removal witnesses\n";
}catch(const std::exception&e){std::cerr<<e.what()<<'\n';return 1;}}
