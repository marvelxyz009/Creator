// A non-mutating byte-for-byte check of all offline game and Studio artifacts.
const {execFileSync}=require('node:child_process'),path=require('node:path');
execFileSync(process.execPath,[path.resolve(__dirname,'../scripts/build-standalone.cjs'),'--check'],{stdio:'inherit'});
