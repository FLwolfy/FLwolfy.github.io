import firework from 'mouse-firework'

firework({
  excludeElements: ['a'],
  particles: [
    {
      shape: 'circle',
      move: ['emit'],
      easing: 'easeOutExpo',
      colors: ['rgba(180,120,255,0.9)', 'rgba(255,180,120,0.9)', 'rgba(120,180,255,0.9)'],
      number: 15,
      duration: [900, 1300],
      shapeOptions: { radius: [3, 6], alpha: 0.9, lineWidth: 2 },
    },
    {
      shape: 'circle',
      move: ['diffuse'],
      easing: 'easeOutExpo',
      colors: ['rgba(255,255,255,0.7)'],
      number: 1,
      duration: [900, 1300],
      shapeOptions: { radius: 5, alpha: 0.5, lineWidth: 3 },
    },
  ],
})
