#!/bin/sh
# Alle neun Level mit zwei Helden, je drei Läufe, zwei Käufe je Gabe: Siege, Stufe und Zeit. Dauert etwa eine Minute.
(for l in 0 1 2 3 4 5 6 7 8; do for h in tikk bram; do echo "$h 3 level $l 2"; done; done) | xargs -P 5 -L 1 node tools/balance.mjs | sort | sed -E 's/.*level ([0-9]) ([a-z]+) [a-z]+:([a-z]+) ([0-9]+)s (St[0-9]+).*/\1 \2 \3 \4s \5/; t; s/^level ([0-9]) ([a-z]+) .*/\1 \2 offen/' | awk '{k=$1" "$2; l[k]=l[k]"  "$3" "$4" "$5; if($3=="sieg")s[k]++; if(!(k in o)){o[k]=1; n[++i]=k}} END{for(j=1;j<=i;j++){print n[j]": "s[n[j]]+0"/3"l[n[j]]; g+=s[n[j]]} print g"/54"}'
