/* Знак «Проявка»: восьмигранное кольцо, верхняя грань — охра, остальные загораются ходами. */
(function(){
  var K=Math.cos(Math.PI/8);
  var C={night:'#030508',plane:'#132C4B',light:'#20D2DB',ochre:'#C69732',text:'#E8E4F0',paper:'#EDE7DC'};
  var NS='http://www.w3.org/2000/svg';
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function facets(size,stem){
    var R=size/(2*K),r=R-stem/K,c=size/2,out=[];
    function p(rad,a){return (c+rad*Math.cos(a)).toFixed(2)+','+(c+rad*Math.sin(a)).toFixed(2);}
    for(var i=0;i<8;i++){var a1=(-112.5+45*i)*Math.PI/180,a2=(-67.5+45*i)*Math.PI/180;out.push([p(R,a1),p(R,a2),p(r,a2),p(r,a1)].join(' '));}
    return out;
  }
  function draw(svg,size,stem,gap,fills,bg){
    svg.textContent='';
    facets(size,stem).forEach(function(pts,i){
      var pg=document.createElementNS(NS,'polygon');
      pg.setAttribute('points',pts);pg.setAttribute('fill',fills[i]);
      pg.setAttribute('stroke',bg);pg.setAttribute('stroke-width',gap);
      svg.appendChild(pg);
    });
    return svg.querySelectorAll('polygon');
  }
  // логотип в шапке: образец alena — охра, три грани света, четыре PLANE
  document.querySelectorAll('[data-ring]').forEach(function(svg){
    draw(svg,216.6,46,3,[C.ochre,C.light,C.light,C.light,C.plane,C.plane,C.plane,C.plane],C.night);
  });
  // большой знак: грани тёмные, загораются по очереди
  document.querySelectorAll('[data-mark]').forEach(function(svg){
    var split=svg.hasAttribute('data-split');
    var base=[C.ochre].concat(Array(7).fill(C.plane));
    var polys=draw(svg,400,118,5,base,C.night);
    var target=split?[C.ochre,C.light,C.light,C.light,C.light,C.ochre,C.ochre,C.ochre]:[C.ochre,C.light,C.light,C.light,C.plane,C.plane,C.plane,C.plane];
    if(split){ // 5 граней «кто ты» (первая — охра) и 3 грани «сегодня»
      target=[C.ochre,C.light,C.light,C.light,C.light,C.paper,C.paper,C.paper];
    }
    function light(){
      target.forEach(function(col,i){
        if(reduce){polys[i].setAttribute('fill',col);return;}
        setTimeout(function(){polys[i].setAttribute('fill',col);},300+i*260);
      });
    }
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){light();io.disconnect();}});},{threshold:.2});
      io.observe(svg);
    } else light();
  });
})();
