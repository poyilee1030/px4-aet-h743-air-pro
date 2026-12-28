#!/usr/bin/env bash
# 實測 PX4 v1.17.0 的 check_free_space()：把 src/modules/logger/util.cpp 裡的函式原樣抽出來編譯，只換掉「磁碟多大」。
# 假磁碟 128 MB，每個紀錄資料夾算 20 MB。放 4 個（用掉 80，剩 48），看 SDLOG_DIRS_MAX 是 0 和 2 時各做什麼。
set -euo pipefail
px4="$(cd "$(dirname "$0")/../../.." && pwd)/.work/px4"; w="$(mktemp -d)"; trap 'rm -rf -- "$w"' EXIT
{ cat <<'C'
#include <cstdio>
#include <cstdint>
#include <climits>
#include <cstdlib>
#include <dirent.h>
#include <string>
#include <vector>
#include <sys/stat.h>
#define PX4_ERROR (-1)
#define PX4_OK 0
#define PX4_INFO(f,...) printf("  PX4: " f "\n",##__VA_ARGS__)
#define PX4_ERR PX4_INFO
#define LOG_DIR_LEN 256
#define mavlink_log_critical(p,f,...) printf("  PX4: " f "\n",##__VA_ARGS__)
typedef void* orb_advert_t; typedef uint64_t px4_statfs_buf_f_bavail_t;
namespace events{enum class Log{Error};static int ID(const char*){return 0;}template<class T>void send(int,Log,const char*,T){}}
static int count(const char*d){DIR*p=opendir(d);int n=0;while(dirent*e=readdir(p))n+=e->d_name[0]!='.';closedir(p);return n;}
struct fakefs{uint64_t f_blocks,f_bsize,f_bavail;};
static int fake(const char*d,fakefs*b){b->f_bsize=4096;b->f_blocks=128ull*1048576/4096;b->f_bavail=(128ull-20*count(d))*1048576/4096;return 0;}
static int remove_directory(const char*d){return rmdir(d);}
#define statfs fakefs
C
  sed -n '/^int check_free_space/,/^}/p' "$px4/src/modules/logger/util.cpp" | sed 's/if (statfs(log_root_dir/if (fake(log_root_dir/'
  cat <<'C'
#undef statfs
int main(){for(int keep:{0,2}){system("rm -rf d && mkdir -p d/sess100 d/sess101 d/sess102 d/sess103");orb_advert_t m=nullptr;int i=0;
printf("SDLOG_DIRS_MAX=%d，原本 %d 個資料夾\n",keep,count("d"));int r=check_free_space("d",keep,m,i);printf("  結果：%s，剩 %d 個資料夾\n",r==0?"可以記錄":"不記錄",count("d"));}}
C
} > "$w/t.cpp"
sed -i '1i #include <unistd.h>' "$w/t.cpp"; cd "$w"; g++ -w -o t t.cpp && ./t
