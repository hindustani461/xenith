const paths={
  chevron:'M9 6l6 6-6 6',
  edit:'M13 6l5 5M4 15l-1 6 6-1L21 8l-5-5Z',
  send:'M3 3l18 9-18 9 3-9-3-9Zm3 9h14',
  sound:'M3 9h4l5-5v16l-5-5H3ZM15 8q4 4 0 8m3-11q7 7 0 14',
  spark:'M10 3C9 10 8 11 2 12c6 1 7 2 8 9 1-7 2-8 8-9-6-1-7-2-8-9ZM19 2v6m-3-3h6',
  mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
  sprout:'M12 21v-8C12 5 18 4 22 4Q22 13 12 13M12 17Q12 8 2 8Q2 17 12 17M5 21h14',
  basket:'M2 10h20l-2 10H4ZM6 10l4-7m8 7-4-7m-4 11v2m4-2v2',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  down:'M6 9l6 6 6-6',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q3.5 12 12 22Q20.5 12 12 2',
  user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 11h18m-12 5h6m-3-2v4',
  receipt:'M5 3h14v19l-3-2-4 2-4-2-3 2ZM9 8h6m-6 4h6m-6 4h3',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5.5 5.5',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 8h.01M12 12v5',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'m6 6 12 12M6 18 18 6',
  bag:'M4 8h16l1 13H3ZM8 10V6a4 4 0 0 1 8 0v4',
  check:'m4 12 5 5L20 6',home:'M3 10l9-7 9 7v11h-6v-8H9v8H3Z'
}
const icon=name=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`
const logo=`<svg aria-hidden="true" viewBox="0 0 52 52">
<path fill="#046846" d="M24 29C8 31 4 19 3 10c13 0 21 7 21 19"/>
<path fill="#06a36a" d="M26 26Q23 4 49 2q-1 22-23 24"/>
<path d="M12 17q9 5 14 16 5-15 15-23-11 7-16 17Z" fill="white"/>
<path d="M2 28q26 3 39 16l-9 5Q19 37 4 35Zm6 11q12 2 20 11C19 51 12 47 8 39Z" fill="#05875c"/>
<path d="M27 32q9-5 23-5l-2 8-12 2Zm12 7 8-1-4 5Z" fill="#68b83b"/></svg>`
const pic=id=>`<div aria-hidden="true" class="pic" style="background-position:${id%3*50}% ${Math.floor(id/3)*50}%"></div>`

Object.assign(paths,{
  heart:'M12 21 3 12C-3 4 8 0 12 7 16 0 27 4 21 12Z',
  box:'m12 2 10 5v10l-10 5-10-5V7Zm-10 5 10 5 10-5M12 12v10M7 4.5l10 5',
  centre:'M2 21V7l10-5 10 5v14ZM6 21V10h12v11m-12-7h12M6 17h12',
  users:'M11 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M1 21v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M15 4a4 4 0 0 1 0 8m2 2q6 0 6 7',
  leaf:'M5 18Q-3 4 21 3Q22 24 5 18M3 21l11-10',
  chat:'M21 13a6 6 0 0 1-6 6H9l-6 3V9a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6ZM8 9h8M8 13h5',
  list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3',
  truck:'M5 17H2V5h12v12H9M14 9h4l4 5v3h-2m-6 0h2M9 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m11 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  switch:'M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4',
  shop:'M3 10v11h18V10M2 10l2-7h16l2 7q-3 5-7 0-3 5-6 0-4 5-7 0M9 21v-6h6v6',
  clock:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 6v6l4 3',
  scale:'M3 21h18l-2-10H5ZM6 11a6 6 0 1 1 12 0M12 10l3-4M9 16h6'
})
const sun='<svg class="sun" aria-hidden="true" width="24" height="24" viewBox="0 0 32 32"><circle cx="12" cy="12" r="7" fill="#ffb927"/><path d="M12 1v2M1 12h2m18 0h2M4 4l2 2M20 4l-2 2M4 20l2-2" stroke="#de8d0a" stroke-width="2" stroke-linecap="round"/><path d="M11 27a5 5 0 0 1 1-10 7.5 7.5 0 0 1 14 .5A4.8 4.8 0 0 1 25 27Z" stroke="#7096b0" stroke-width="1.5" fill="#f5fcff"/></svg>'
