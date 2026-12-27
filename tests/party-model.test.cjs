'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {PortraitBook}=require('../PC-Preview/party-model.js');
test('portraits wait three seconds, refresh after seven follower levels and keep identities separate',()=>{
 const b=new PortraitBook();b.select('inigo',0);
 assert.equal(b.capture('inigo',20,2.999,'first'),false);
 assert.equal(b.capture('inigo',20,3,'first'),true);
 b.select('lucien',4);
 assert.equal(b.capture('inigo',27,10,'wrong actor'),false);
 assert.equal(b.capture('lucien',8,7,'second'),true);
 b.select('inigo',8);
 assert.equal(b.capture('inigo',26,12,'too early'),false);
 assert.equal(b.capture('inigo',27,12,'renewed'),true);
 assert.equal(b.images.get('inigo').photo,'renewed');
 assert.equal(b.images.get('lucien').photo,'second');
 b.close();assert.equal(b.capture('inigo',34,20,'closed'),false);
 b.reset();assert.equal(b.images.size,0);
});
test('player retains five-level milestones and invalid captures do not advance cadence',()=>{
 const b=new PortraitBook();b.select('player',0);
 assert.equal(b.capture('player',24,3,''),false);
 assert.equal(b.capture('player',24,3,'p1'),true);
 b.select('player',4);assert.equal(b.capture('player',25,7,'p2'),true);
 assert.equal(b.capture('player',24,12,'old'),false);
});
