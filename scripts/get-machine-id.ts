const { machineId } = require('node-machine-id')

async function printId() {
    try {
        const id = await machineId()
        console.log('Machine ID:', id)
    } catch (e) {
        console.error(e)
    }
}
printId()
