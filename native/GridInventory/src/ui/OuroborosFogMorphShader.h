#pragma once
namespace FUI::OuroborosFogMorph {
inline constexpr char ShaderSource[]=R"HLSL(
cbuffer Morph : register(b0) { float4 phases; float4 display; float4 oldBoxes[4]; float4 newBoxes[4]; };
Texture2D outgoingMenu : register(t0);
Texture2D incomingMenu : register(t1);
SamplerState menuSampler : register(s0);
struct Vertex { float4 position:SV_POSITION; float2 uv:TEXCOORD0; };
Vertex VSMain(uint id:SV_VertexID) {
    Vertex o; o.uv=float2((id<<1)&2,id&2);
    o.position=float4(o.uv*float2(2,-2)+float2(-1,1),0,1); return o;
}
float4 panelBox(float2 pixel,bool oldPage) {
    [unroll] for(int i=0;i<4;i++) {
        float4 box=oldPage?oldBoxes[i]:newBoxes[i];
        if(all(box.zw>0) && all(pixel>=box.xy) && all(pixel<=box.xy+box.zw))return box;
    }
    return float4(0,0,display.xy);
}
float journalVertex(float2 cell,float2 dimensions) {
    float2 g=cell*float2(24,14)/dimensions;
    return clamp(.5+.17*sin(g.x*.79+g.y*.87)+.14*sin(g.x*1.73-g.y*1.27)+.11*cos(g.x*2.91+g.y*2.13),.04,.96);
}
// Same two triangles per cell as OuroborosFogReveal.draw. Return the
// analytical screen-pixel gradient as well as the interpolated scalar value.
float3 journalField(float2 pixel,float4 box,float scale) {
    float2 cells=clamp(ceil(box.zw/(44*scale)),float2(3,2),float2(24,14));
    float2 p=saturate((pixel-box.xy)/max(box.zw,1))*cells;
    float2 i=min(floor(p),cells-1), f=p-i;
    float a=journalVertex(i,cells), d=journalVertex(i+1,cells);
    float2 slope;
    if(f.x>=f.y){float b=journalVertex(i+float2(1,0),cells);slope=float2(b-a,d-b);}
    else{float c=journalVertex(i+float2(0,1),cells);slope=float2(d-c,c-a);}
    return float3(a+dot(f,slope),slope*cells/max(box.zw,1));
}
float4 dissolve(Texture2D source,float2 uv,float coverage,bool oldPage) {
    float4 ink=source.Sample(menuSampler,uv);
    if(coverage<=0)return ink;
    if(coverage>=1)return 0;
    float scale=max(.1,min(display.x/1280,display.y/720));
    float2 px=uv*display.xy;
    float4 box=panelBox(px,oldPage);
    float visible=1-coverage,cut=.99-visible*1.04;
    float3 field=journalField(px,box,scale);
    float dist=(field.x-cut)/max(length(field.yz),.00001);
    float mask=smoothstep(-.5,.5,dist);
    float rim=(1-smoothstep(.425*scale-.4,.425*scale+.4,abs(dist)))*.78;
    float dark=(1-smoothstep(1.5*scale-.4,1.5*scale+.4,abs(dist)))*.82;
    float4 remaining=ink*mask;
    float edgeAlpha=(rim+dark*(1-rim))*ink.a;
    float3 edgeRGB=((float3(184,189,199)/255)*rim+(float3(9,11,16)/255)*dark*(1-rim))*ink.a;
    remaining=float4(edgeRGB,edgeAlpha)+remaining*(1-edgeAlpha);
    // Reconstruct the upward ribbon from crossings of the actual clipped
    // mesh. Sampling the original alpha keeps mist attached to real artwork.
    float rise=(10+28*visible)*scale, distance0=field.x-cut;
    float alpha=0;
    [unroll] for(int k=1;k<=3;k++) {
        float t=k/3.0, y=px.y+t*rise;
        float distance1=journalField(float2(px.x,y),box,scale).x-cut;
        if(distance0*distance1<=0 && abs(distance1-distance0)>.00001){
            float fraction=(k-1+saturate(-distance0/(distance1-distance0)))/3;
            float2 q=uv+float2(0,rise*fraction/display.y);
            if(y<=box.y+box.w+rise/3)alpha=max(alpha,.72*(1-fraction)*source.SampleLevel(menuSampler,q,0).a);
        }
        distance0=distance1;
    }
    float3 pigment=float3(3,5,8)/255;
    float4 vapor=float4(pigment*alpha,alpha);
    return remaining+vapor*(1-remaining.a);
}
float4 PSMain(Vertex v):SV_Target {
    float4 prior=outgoingMenu.Sample(menuSampler,v.uv),current=incomingMenu.Sample(menuSampler,v.uv);
    if(display.w>.5 && all(abs(prior-current)<(.5/255)))return current;
    if(display.z<.5)return prior*(1-phases.x)+current*(1-phases.w);
    float4 former=dissolve(outgoingMenu,v.uv,phases.x,true);
    float4 next=dissolve(incomingMenu,v.uv,phases.w,false);
    return next+former*(1-next.a);
}
)HLSL";
}
