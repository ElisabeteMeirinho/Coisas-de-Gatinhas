const Reforms={
 backgrounds:['Gemini_Generated_Image_glqkz6glqkz6glqk.jfif','Gemini_Generated_Image_1yi4at1yi4at1yi4.jfif','Gemini_Generated_Image_1yi4at1yi4at1yi4 (1).jfif','Gemini_Generated_Image_1yi4at1yi4at1yi4 (2).jfif'],
 stage(){return Math.min(3,S.ch*3+S.chapterProgress)},
 preloadNext(){const stage=this.stage()+1;if(stage>=this.backgrounds.length||this.preloaded===stage||typeof Image==='undefined')return;this.preloaded=stage;this.nextImage=new Image();this.nextImage.src=new URL('assets/scenes/'+encodeURIComponent(this.backgrounds[stage]),document.baseURI).href},
 image(){return 'url("'+new URL('assets/scenes/'+encodeURIComponent(this.backgrounds[this.stage()]),document.baseURI).href+'"), url("'+new URL('assets/scenes/damaged.webp',document.baseURI).href+'")'},
 check(){const done=Math.min(S.ch,REFORMS.length);for(let i=0;i<done;i++)if(!S.reforms.includes(REFORMS[i].id))S.reforms.push(REFORMS[i].id);const scene=$('scene'),stage=this.stage(),prev=scene.dataset.r;scene.dataset.r=stage;scene.style.setProperty('--room-image',this.image());this.preloadNext();if(prev!==undefined&&prev!==String(stage)){scene.classList.remove('room-upgrade');void scene.offsetWidth;scene.classList.add('room-upgrade');setTimeout(()=>scene.classList.remove('room-upgrade'),900)}}
};
