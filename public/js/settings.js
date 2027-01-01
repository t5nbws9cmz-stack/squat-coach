// 설정: 목표 중량, 목표 날짜, 일주일 스쿼트 횟수, 바 위치. 이 휴대폰의 브라우저에만 둔다.
import{isDay}from'./records.js';

const KEY='squat-coach-settings';
// 망가진 값은 비운다. 바 위치의 기본값은 하이바다
export const tidy=o=>({
  weight:typeof o?.weight==='number'&&o.weight>0&&o.weight<=500?o.weight:null,
  date:isDay(o?.date)?o.date:null,
  week:Number.isInteger(o?.week)&&o.week>=1&&o.week<=14?o.week:null,
  barPos:o?.barPos==='low'?'low':'high',
});
export const parseWeek=s=>{const t=s.trim();if(!t)return null;return/^\d{1,2}$/.test(t)&&+t>=1&&+t<=14?+t:undefined};
export function loadSettings(){try{return tidy(JSON.parse(localStorage.getItem(KEY)))}catch{return tidy(null)}}
export const saveSettings=o=>localStorage.setItem(KEY,JSON.stringify(tidy(o)));
