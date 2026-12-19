export const commands={
 attack:['Атака','KeyJ','Mouse0'],stance:['Боевой режим','KeyV','Mouse2'],push:['Толчок','Space'],
 up:['Вверх','KeyW','ArrowUp'],left:['Влево','KeyA','ArrowLeft'],
 down:['Вниз','KeyS','ArrowDown'],right:['Вправо','KeyD','ArrowRight'],
 run:['Бег','ShiftLeft','ShiftRight'],quiet:['Тише','ControlLeft','ControlRight','KeyC'],
 act:['Действие','KeyE'],ccw:['Камера влево','KeyQ'],cw:['Камера вправо','KeyR'],
 plus:['Приблизить','Equal','NumpadAdd'],minus:['Отдалить','Minus','NumpadSubtract'],
 reset:['Масштаб 1×','Digit0','Numpad0'],map:['Карта','KeyM'],pause:['Пауза','Escape']
}
export const standard=()=>Object.fromEntries(Object.entries(commands).map(([k,a])=>[k,a[1]]))
const labels={Mouse0:'ЛКМ',Mouse2:'ПКМ',ShiftLeft:'Shift',ShiftRight:'R Shift',ControlLeft:'Ctrl',ControlRight:'R Ctrl',Equal:'+',Minus:'−',Escape:'Esc',Space:'Пробел',ArrowUp:'↑',ArrowLeft:'←',ArrowRight:'→',ArrowDown:'↓',NumpadAdd:'Num +',NumpadSubtract:'Num −',Numpad0:'Num 0'}
export const keyName=code=>labels[code]||code.replace(/^Key|^Digit/,'')
export function resolve(bindings,code){
 return Object.keys(commands).find(key=>bindings[key]===code||commands[key].slice(2).includes(code))
}
export function rebind(bindings,key,code){
 if(!/^(Key[A-Z]|Digit[0-9]|Space|ShiftLeft|ControlLeft|Equal|Minus|Escape)$/.test(code))
  return 'Выбери букву, цифру, пробел, левый Shift или Ctrl, + или −'
 const owner=resolve(bindings,code)
 if(owner&&owner!==key)return 'Занято · '+commands[owner][0]
 if(code==='Escape'&&key!=='pause')return 'Esc зарезервирована для паузы'
 bindings[key]=code
 return ''
}
export function mode(choice,last,touch,fine,coarse){
 if(choice==='desktop'||choice==='mobile')return choice
 if(last)return last
 return coarse||touch&&!fine?'mobile':'desktop'
}
export function caption(o,p,mobile,bindings){
 const door=o.type==='door'
 if(door&&o.locked)return 'Дверь заперта'
 const verb=door?p.closing===o.site?'Отменить':p.opened[o.site]?'Закрыть':'Открыть':o.type==='box'?'Взять':o.to>p.z?'Вверх':'Вниз'
 if(mobile)return verb
 return '['+keyName(bindings.act)+'] '+verb+(door?(p.closing===o.site?' закрытие':' дверь'):'')
}
