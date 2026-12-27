// Passive paired side frames; native quest category ornaments retain their owner.
class OuroborosQuestHeading {
    static function main(mc:MovieClip):Void {
        mc.hitTestDisable=true;mc.tabEnabled=false;mc.__OuroborosPlainBacking=true;
        mc.__fit52=new OuroborosFittedArt(mc,"quest",true);
        mc.__fit52.fit(324,32);
    }
}
