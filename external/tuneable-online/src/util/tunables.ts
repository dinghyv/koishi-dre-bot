import axios from 'axios'
import fs from 'fs'
import { logger } from '../logger/logger'
import * as paths from '../paths'

let tunables_data: any = read_tunables_file()
let labels_data: any = JSON.parse(fs.readFileSync(paths.LABELS_PATH, 'utf8'))

function read_tunables_file() {
  if (fs.existsSync(paths.TUNABLES_PATH)) {
    const tunables_raw_data = fs.readFileSync(paths.TUNABLES_PATH, 'utf8')
    return JSON.parse(tunables_raw_data)
  } else {
    return null
  }
}

export async function download_tunables(): Promise<string> {
  try {
    const response = await axios.get('https://api.rdo.gg/tunables/gta/ps5/')
    const json_data = response.data

    fs.writeFileSync(paths.TUNABLES_PATH, JSON.stringify(json_data, null, 2))

    tunables_data = read_tunables_file()

    logger.info('Tunables downloaded.')

    return paths.TUNABLES_PATH
  } catch (error) {
    logger.error('Exception in download_tunables: ' + error)
    throw error
  }
}

export function get_tunable(tunable: string): any {
  if (!tunables_data || !tunables_data.contents?.tunables?.BASE_GLOBALS) return 'invalid'
  const tunable_value = tunables_data.contents.tunables.BASE_GLOBALS[tunable]

  if (tunable_value !== undefined) {
    if (typeof tunable_value === 'string' && labels_data[tunable_value] !== undefined) {
      return labels_data[tunable_value]
    } else {
      return tunable_value
    }
  } else {
    // logger.warn(`Could not found tunable: ${tunable}`)
    return 'invalid'
  }
}