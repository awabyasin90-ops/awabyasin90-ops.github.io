const stages=[
 {title:'Sensing',bullets:['Proposed inputs: camera, LiDAR, IMU and wheel encoders.','Sensor drivers pass observations onward; mission decisions happen later.'],topics:'/scan · /imu/data · camera image'},
 {title:'Perception',bullets:['Packages define signs, obstacles, lanes and targets.','Message schemas exist; detector entry points remain stubs.'],topics:'/stage_sign · /obstacles · /lane_center'},
 {title:'Mission + safety',bullets:['The planned mission state machine selects the next task.','Safety can override it and request an emergency stop.'],topics:'/mission_state · /safety_status'},
 {title:'Navigation',bullets:['Local goals and Nav2 are designed to create route commands.','A complete autonomous run has not been demonstrated.'],topics:'/cmd_vel · navigation goals'},
 {title:'Command arbitration',bullets:['The command mux gives emergency stop top priority.','Manual override, mission hold and autonomous commands follow.'],topics:'/teleop_cmd_vel · /safe_cmd_vel'},
 {title:'STM32 bridge',bullets:['The planned bridge sends safe movement requests to the controller.','It reads status back; its node body is still a stub.'],topics:'/safe_cmd_vel · /stm32/status'}
];
const scenarios=[
 {name:'Clear route',input:'Lane center visible; LiDAR route clear',state:'Continue navigation',command:'Bounded movement request',active:[0,1,2,3,4,5]},
 {name:'Obstacle',input:'Obstacle blocks the intended route',state:'Wait and request a new route',command:'Hold movement while replanning',active:[0,1,2,3,4]},
 {name:'Manual override',input:'Operator selects manual control',state:'Manual command takes priority',command:'Bounded teleoperation request',active:[2,4,5]},
 {name:'Emergency stop',input:'Emergency flag or lost heartbeat',state:'Safety override',command:'Zero movement request',active:[0,2,4,5]}
];
export function mountTeknoShowcase(root){
 root.innerHTML=`<div class="tekno-head"><div><span class="tekno-kicker">Software architecture study</span><h3>From sensor evidence to a safe command</h3><p>Explore the ROS 2 architecture I led for TeknoSudan's UGV.</p></div><span class="tekno-state">FIELD RUN NOT VERIFIED</span></div>
 <div class="tekno-flow" role="group" aria-label="Software architecture stages"></div>
 <div class="tekno-detail" aria-live="polite"><strong></strong><ul></ul><code></code></div>
 <div class="tekno-lab"><div><span class="tekno-kicker">Decision lab</span><h3>Change the input. Follow the priority.</h3><p>These are illustrative decisions from the documented design, not recorded vehicle telemetry.</p><div class="tekno-scenarios" role="group" aria-label="Example software scenarios"></div></div>
 <div class="tekno-trace" aria-live="polite"><div><small>EXAMPLE INPUT</small><strong data-trace="input"></strong></div><div><small>DESIGNED DECISION</small><strong data-trace="state"></strong></div><div><small>COMMAND REQUEST</small><strong data-trace="command"></strong></div></div></div>
 <p class="tekno-source">Source: TeknoSudan critical-design report and the local seven-package ROS 2 workspace. Message definitions and architecture are present; several node entry points and the full-system launch are still stubs.</p>`;
 const flow=root.querySelector('.tekno-flow'),details=root.querySelector('.tekno-detail');
 const scenarioChoices=root.querySelector('.tekno-scenarios');
 let selectedStage=0,selectedScenario=0;
 stages.forEach((stage,i)=>{const button=document.createElement('button');button.type='button';button.className='tekno-node';
  button.innerHTML=`<span>${String(i+1).padStart(2,'0')}</span><strong>${stage.title}</strong>`;
  button.onclick=()=>selectStage(i);flow.append(button)});
 scenarios.forEach((scenario,i)=>{const button=document.createElement('button');button.type='button';button.textContent=scenario.name;
  button.onclick=()=>selectScenario(i);scenarioChoices.append(button)});
 function selectStage(i){selectedStage=i;const stage=stages[i];
  [...flow.children].forEach((button,j)=>button.setAttribute('aria-pressed',String(j===i)));
  details.querySelector('strong').textContent=stage.title;
  const list=details.querySelector('ul');list.replaceChildren();for(const point of stage.bullets){const item=document.createElement('li');item.textContent=point;list.append(item)}
  details.querySelector('code').textContent=stage.topics;
 }
 function selectScenario(i){selectedScenario=i;const scenario=scenarios[i];
  [...scenarioChoices.children].forEach((button,j)=>button.setAttribute('aria-pressed',String(j===i)));
  root.querySelector('[data-trace="input"]').textContent=scenario.input;
  root.querySelector('[data-trace="state"]').textContent=scenario.state;
  root.querySelector('[data-trace="command"]').textContent=scenario.command;
  [...flow.children].forEach((button,j)=>button.classList.toggle('in-route',scenario.active.includes(j)));
  selectStage([3,1,4,2][i]);
 }
 selectStage(selectedStage);selectScenario(selectedScenario);
}
