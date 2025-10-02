export function get_cloud_time_as_int(): bigint {
    return BigInt(Math.floor(Date.now() / 1000));
  }
  
  export function get_seed_value(): bigint {
    const cloud_time = get_cloud_time_as_int();
    const seed = (cloud_time - BigInt(21600)) / BigInt(86400);
    return seed;
  }
  
  export function swap_int<T>(array: T[], index1: number, index2: number): void {
    const temp = array[index1];
    array[index1] = array[index2];
    array[index2] = temp;
  }
  
  export function system_round(a1: number): number {
    const v1 = Math.floor(a1 + 0.5);
    return (v1 !== -Infinity && a1 + 0.5 !== v1) ? v1 - v1 % 2 : v1;
  }
  
  // 如需 system_ceil 和 system_floor，可解注释并完善类型
  /*
  export function system_ceil(a1: number): number {
    const v1 = Math.floor(a1);
    return (v1 !== -Infinity && a1 !== v1) ? (v1 % 2 === 0 ? v1 : v1 + 1) : a1;
  }
  
  export function system_floor(a1: number): number {
    const v1 = Math.floor(a1);
    return (v1 !== -Infinity && a1 !== v1) ? (v1 % 2 === 0 ? v1 : v1 - 1) : a1;
  }
  */