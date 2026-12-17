export class ApiError extends Error {
  constructor(status, message, detail){super(message);this.status=status;this.detail=detail}
}
const endpoint = path => `/api/backend/${path.replace(/^\/+/, '')}`
export async function request(path, {method='GET', body, form, binary=false, signal}={}){
  const res=await fetch(endpoint(path),{method,signal,headers:{...(body!==undefined?{'Content-Type':'application/json'}:{})},body:form ?? (body !== undefined ? JSON.stringify(body) : undefined)})
  if(!res.ok){const raw=await res.text();let detail;try{detail=JSON.parse(raw)}catch{detail={message:raw}};throw new ApiError(res.status,detail.message||detail.rootMessage||res.statusText,detail)}
  if(binary)return res.blob()
  if(res.status===204)return null
  return res.json()
}
export const templatesApi={
  list:()=>request('templates'),
  get:id=>request(`templates/${id}`),
  draft:id=>request(`templates/${id}/draft`),
  versions:id=>request(`templates/${id}/versions`),
  version:(id,number)=>request(`templates/${id}/versions/${number}`),
  save:(id,revision,payload)=>request(`templates/${id}/draft?expectedRevision=${revision}`,{method:'PUT',body:payload}),
  publish:(id,revision,comment,actor)=>request(`templates/${id}/publish`,{method:'POST',body:{expectedDraftRevision:revision,comment,actor}}),
  create:(code,name,description,payload)=>request('templates',{method:'POST',body:{code,name,description,payload}}),
  preview:(payload,data,action='render/pdf',binary=false,signal)=>request(`editor/${action}`,{method:'POST',body:{payload,data},binary,signal}),
  convert:(payload,format,templateId)=>{
    const query=templateId?`?templateId=${encodeURIComponent(templateId)}`:''
    return request(`editor/convert/${format}${query}`,{method:'POST',body:payload})
  },
  importFile:(file,format)=>{
    const form=new FormData()
    form.append('file',file)
    return request(`editor/import/${format}`,{method:'POST',form})
  },
  validateSource:document=>request('editor/validate-source',{method:'POST',body:document}),
  exportSource:(document,format,signal)=>request(`editor/export/${format}`,{method:'POST',body:document,binary:true,signal})
}
