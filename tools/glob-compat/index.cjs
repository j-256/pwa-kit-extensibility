'use strict'

const {callbackify} = require('node:util')
const {glob, globSync, hasMagic} = require('glob-modern')

// Legacy build tools call glob directly or promisify it, while others use sync and hasMagic
// Delegate pattern matching and ignore handling to the patched implementation in every case
module.exports = Object.assign(callbackify(glob), {sync: globSync, hasMagic})
