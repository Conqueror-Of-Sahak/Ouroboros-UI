// Generated from book-cover-variants.json; no source bitmap edits.
class OuroborosBookCoverData {
    static function wide():Object {return OuroborosBookCoverWideData.get();}
    static function upper():Object {return OuroborosBookCoverUpperData.get();}
    static function party():Object {return OuroborosBookCoverPartyData.get();}
    static function footer():Object {return OuroborosBookCoverFooterData.get();}
    static function compact():Object {return OuroborosBookCoverCompactData.get();}
    static function dynamicSpec():Object {return OuroborosBookCoverDynamicData.get();}
    static function frame(role:String):Object {
        if(role=="upper")return upper();if(role=="party")return party();
        if(role=="footer")return footer();if(role=="compact")return compact();
        return wide();
    }
}
