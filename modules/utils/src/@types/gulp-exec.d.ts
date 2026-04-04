
declare module 'gulp-exec' {

    function exec(fun: any, options: any): NodeJS.ReadWriteStream;


    module.exports = { exec }
}
