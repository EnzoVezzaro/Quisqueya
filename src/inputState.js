// An action may be held by several physical inputs at once. Only the last
// release ends the action; only the first press produces a rising edge.
export function createInputState(){
  const held=new Set(),pressed=new Set(),owners=new Map();
  function press(action,source=action){
    let inputs=owners.get(action);
    if(!inputs)owners.set(action,inputs=new Set());
    if(!inputs.size){held.add(action);pressed.add(action);}
    inputs.add(source);
  }
  function release(action,source=action){
    const inputs=owners.get(action);
    if(!inputs?.delete(source))return;
    if(!inputs.size){owners.delete(action);held.delete(action);}
  }
  function reset(){owners.clear();held.clear();pressed.clear();}
  return {held,pressed,press,release,reset,heldBy:(action,source)=>owners.get(action)?.has(source)??false};
}
