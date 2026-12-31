export function recoverTimedOutExam(exam){
 if(!exam)return false;
 // Older versions automatically submitted and locked the saved exam at expiry.
 if(exam.submitted&&!exam.submissionReason&&Number.isFinite(exam.deadline)&&exam.finished>=exam.deadline){exam.submitted=false;exam.timedOut=true;delete exam.finished;return true}
 return false;
}
export function expireExam(exam,now=Date.now()){
 if(!exam||exam.submitted||exam.timedOut||!Number.isFinite(exam.deadline)||now<exam.deadline)return false;
 exam.timedOut=true;return true;
}
export function reopenExam(exam){
 if(!exam)return;
 exam.submitted=false;exam.deadline=null;exam.timedOut=false;
 delete exam.finished;delete exam.submissionReason;
}
