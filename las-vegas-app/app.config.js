module.exports=({config})=>process.env.LAS_VEGAS_WEB_PREVIEW==='1'
  ? {...config,experiments:{...config.experiments,baseUrl:'/TAFRIVO/las-vegas-preview'}}
  : config;
