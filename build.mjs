// Стартовые данные сервера из public/data.js
import fs from 'node:fs'
const window={};new Function('window',fs.readFileSync('public/data.js','utf8'))(window)
fs.writeFileSync('public/site.json',JSON.stringify({title:'Грани Шоколада',price:1,brand:'Грани Шоколада',theme:'pine',shop:window.SITE},null,1)+'\n')
