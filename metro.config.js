const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')
const { withBloodNative } = require('blood-native/metro')

const config = getDefaultConfig(__dirname)
// O app de comparação tem o próprio Metro e o próprio node_modules
config.resolver.blockList = [config.resolver.blockList ?? [], new RegExp(`^${path.join(__dirname, 'react-native', '/').replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')}`)].flat()

module.exports = withBloodNative(config)
