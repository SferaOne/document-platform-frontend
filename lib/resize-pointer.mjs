/** Pure pointer geometry. CSS zoom scales rectangles and pointer distances equally. */
export const PX_PER_MM=2.7
export function pointerMm(startMm,startPx,clientPx,zoomPercent,axisLimit=1000){
 const zoom=Number(zoomPercent)/100
 if(!Number.isFinite(zoom)||zoom<=0)throw Error('Неверный масштаб Canvas')
 const mm=Number(startMm)+(Number(clientPx)-Number(startPx))/(PX_PER_MM*zoom)
 if(!Number.isFinite(mm))throw Error('Неверная координата указателя')
 const limit=Math.max(5,Number(axisLimit)||1000)
 return Math.max(5,Math.min(limit,Math.round(mm*2)/2))
}
export function sizeFromPixels(pixels,zoomPercent){return Number(pixels)/(PX_PER_MM*(Number(zoomPercent)/100))}
