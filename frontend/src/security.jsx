import React from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {Mail, Link2, LockKeyhole, Fingerprint, ShieldCheck} from 'lucide-react';

export function Wordmark(){
  return <div className="wordmark"><ShieldCheck size={33} strokeWidth={2.1}/>CyberShield<span>AI</span></div>
}

function Crystal(){
  const ref = React.useRef(null);
  React.useEffect(()=>{
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    ctx.scale(3,3);
    const shield = new Path2D('M120 14 C153 36 188 45 222 52 L222 117 Q220 205 120 253 Q20 205 18 117 L18 52 Q75 40 120 14 Z');
    const gradient=(x1,y1,x2,y2,colors)=>{
      const g=ctx.createLinearGradient(x1,y1,x2,y2);
      colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
      return g;
    };
    function layer(scale,colors,width){
      ctx.save();
      ctx.translate(120,130);ctx.scale(scale,scale);ctx.translate(-120,-130);
      ctx.fillStyle=gradient(20,30,216,225,colors);
      ctx.strokeStyle=gradient(10,0,227,260,['#d6fffe','#3dd6b2','#efffff','#22ae97','#93fff5']);
      ctx.lineWidth=width;ctx.fill(shield);ctx.stroke(shield);ctx.restore();
    }
    layer(1,['#3ef5c9','#087867','#063e42','#00554e'],2);
    layer(.95,['#b9fff1','#239f91','#0c5554','#5afad5'],1);
    layer(.89,['#03605d','#063536','#072a31','#064c47'],2);
    ctx.save();ctx.clip(shield);
    ctx.fillStyle=gradient(15,0,125,240,['#a2ffed70','#4df5d220','#24f8d401']);
    ctx.fill(new Path2D('M120 14 L120 253 H0 V0 Z'));
    for(let y=12;y<260;y+=5)for(let x=15;x<225;x+=5){
      ctx.fillStyle='rgba(136,255,236,'+(.15*(1+Math.cos(x/36)))+')';
      ctx.fillRect(x,y,1,1);
    }
    ctx.restore();
    ctx.lineWidth=14;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.strokeStyle='#a3ffea';ctx.shadowColor='#00ffbf';ctx.shadowBlur=40;
    ctx.stroke(new Path2D('M77 126 L107 155 L164 96'));
  },[]);
  return <canvas width="720" height="810" ref={ref}/>;
}

export function SecurityVisual(){
  const reduced=useReducedMotion();
  return <section className="identity">
    <Wordmark/>
    <div className="radar" aria-hidden="true">
      <div className="orbit outer"/><div className="orbit middle"/><div className="orbit inner"/>
      <div className="sweep"/>
      <motion.div className="crystal" animate={reduced?{}:{y:[0,-9,0]}} transition={{duration:6,repeat:Infinity,ease:'easeInOut'}}><Crystal/></motion.div>
      {[Mail,Link2,Fingerprint,LockKeyhole].map((Icon,i)=><motion.div key={i} className={'satellite sat'+i} initial={reduced?false:{opacity:0,scale:.7}} animate={{opacity:1,scale:1}} transition={{delay:.15+i*.08}}><Icon size={22}/></motion.div>)}
    </div>
    <div className="identity-copy"><h2>Spot threats <span>before you click.</span></h2><p>Check links and emails for phishing signals and see what makes them suspicious.</p></div>
  </section>
}
