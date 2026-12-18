const assert=require('node:assert/strict');

const previousMessage='『不好意思，外面雨太大了，所以今晚會在朋友家住。不用擔心我，記得早點睡。』';
const approvedMessage='『不好意思，外面雨太大了，我現在走不了，今晚就先在花店住一晚。不用擔心我，記得早點睡。』';

function applyApprovedRainMessage(body){
  assert.equal(body.split(previousMessage).length,2,'The original rain message occurs once');
  return body.replace(previousMessage,approvedMessage);
}

module.exports={applyApprovedRainMessage};
