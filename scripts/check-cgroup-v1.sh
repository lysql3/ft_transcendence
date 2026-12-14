#!/bin/sh

if ! command -v docker >/dev/null 2>&1; then
  echo "Judge0 setup failed: Docker CLI is required." >&2
  exit 1
fi

if ! cgroup_info=$(docker info --format '{{.CgroupVersion}} {{.MemoryLimit}}'); then
  echo "Judge0 setup failed: could not query the Docker daemon." >&2
  exit 1
fi

case "$cgroup_info" in
  '1 true')
    exit 0
    ;;
  '1 false')
    echo 'Judge0 setup failed: Docker uses cgroup v1, but the v1 memory controller is unavailable.' >&2
    echo 'Judge0 1.13.1 needs CONFIG_MEMCG_V1 on kernels with that option.' >&2
    ;;
  *)
    echo 'Judge0 setup failed: Judge0 1.13.1 requires cgroup v1 with the memory controller enabled.' >&2
    ;;
esac

echo 'See the README section on Judge0 cgroups for local and external deployment options.' >&2
exit 1
