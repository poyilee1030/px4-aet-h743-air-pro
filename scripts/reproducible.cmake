# 由 build.sh 用 CMAKE_PROJECT_INCLUDE 帶進 PX4，在 project() 之後執行。
# 讓 __FILE__ 印出 /px4/... 而不是這台電腦上的完整路徑，韌體才不會跟著資料夾位置改變。
add_compile_options("-fmacro-prefix-map=${CMAKE_SOURCE_DIR}=/px4")
