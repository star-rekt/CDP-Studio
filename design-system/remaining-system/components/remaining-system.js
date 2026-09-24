/* SAC remaining design-system families. Native Figma Plugin API entry.
   Builds promo, tile, image, and channel-layout components in the shared test file. */
const LOGO_SVG = "<svg width=\"547\" height=\"249\" viewBox=\"0 0 547 249\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M24.8808 226.667C23.9773 231.889 19.3964 235.567 14.3818 235.567C13.0537 235.567 11.2376 234.817 9.95456 233.217C9.58411 232.793 9.05103 233.055 8.94261 233.642L6.60247 247.023C6.54826 247.394 6.34045 247.556 5.96097 247.556H2.81669C2.44624 247.556 2.33782 247.394 2.39203 247.023L8.51795 212.328C8.57216 211.957 8.77997 211.795 9.15945 211.795H11.7706C12.1411 211.795 12.2495 211.957 12.1953 212.328L11.9333 213.71C11.8249 214.298 12.3037 214.56 12.7826 214.081C14.4903 212.373 16.4057 211.786 18.0592 211.786C23.8147 211.786 26.8505 215.409 25.947 220.631L24.8808 226.649V226.667ZM17.4177 215.418C14.5354 215.418 11.7706 217.767 11.2376 220.64L10.1714 226.658C9.69253 229.486 11.6622 231.88 14.4903 231.88C17.3183 231.88 20.1915 229.486 20.6704 226.658L21.7366 220.64C22.2154 217.812 20.2457 215.418 17.4177 215.418Z\" fill=\"white\"/>\n<path d=\"M49.1299 227.246C48.2806 232.306 43.8533 236.092 38.0978 236.092C32.3424 236.092 29.4059 232.36 30.2642 227.246L31.493 220.099C32.3424 215.04 36.7154 211.254 42.4709 211.254C48.2264 211.254 51.208 214.985 50.3587 220.099L49.1299 227.246ZM41.8294 214.877C38.5225 214.877 36.1823 217.226 35.7035 220.099L34.4205 227.508C33.9416 230.228 35.7035 232.469 38.7393 232.469C42.0462 232.469 44.4406 230.12 44.9195 227.246L46.2025 219.837C46.6813 217.118 44.8743 214.877 41.8294 214.877Z\" fill=\"white\"/>\n<path d=\"M74.8185 235.187C74.7101 235.449 74.5023 235.558 74.2312 235.558H71.8369C71.5749 235.558 71.4122 235.449 71.358 235.187L69.6503 220.161C69.4877 218.725 69.5961 217.496 69.5961 217.496H69.4335C69.4335 217.496 69.0631 218.725 68.3673 220.161L61.3831 235.187C61.2746 235.449 61.0668 235.558 60.7958 235.558H58.4014C58.1394 235.558 57.9768 235.449 57.9226 235.187L54.9951 212.481C54.9409 212.057 55.212 211.786 55.6908 211.786H59.1062C59.3682 211.786 59.5308 211.894 59.5308 212.156L60.6512 226.495C60.7596 227.932 60.7054 229.106 60.7054 229.106H60.8681C60.8681 229.106 61.2385 227.932 61.9342 226.495L68.5932 212.156C68.7559 211.894 68.9637 211.786 69.2347 211.786H72.0537C72.3248 211.786 72.4784 211.894 72.4784 212.156L74.0776 226.016C74.2403 227.399 74.1318 228.944 74.1318 228.944H74.2945C74.2945 228.944 74.7733 227.399 75.4149 225.962L81.3872 212.156C81.5498 211.894 81.7576 211.786 82.0287 211.786H85.3898C85.8687 211.786 85.9771 212.048 85.7603 212.481L74.8366 235.187H74.8185Z\" fill=\"white\"/>\n<path d=\"M105.95 223.623C105.896 223.994 105.733 224.156 105.363 224.156H91.7739C91.4034 224.156 91.1866 224.319 91.1324 224.689L90.7077 227.192C90.2288 230.065 92.1443 232.415 94.9724 232.415C96.7794 232.415 98.8124 231.348 100.249 229.379C100.511 229.117 100.728 229.008 100.999 229.162L103.556 230.598C103.872 230.761 103.872 230.969 103.664 231.294C102.761 232.523 101.695 233.688 100.303 234.547C98.7581 235.505 96.8427 236.092 94.3309 236.092C88.5754 236.092 85.5937 232.415 86.4973 227.192L87.7261 220.099C88.5754 215.04 92.9485 211.254 98.7039 211.254C104.459 211.254 107.495 214.985 106.592 220.099L105.95 223.614V223.623ZM98.0624 214.886C94.7555 214.886 92.4696 217.235 91.9365 220.108L91.8281 220.696C91.7739 220.958 92.0449 221.012 92.307 221.012H101.686C102.056 221.012 102.273 220.849 102.327 220.479L102.436 219.837C102.914 217.118 101.107 214.877 98.0624 214.877V214.886Z\" fill=\"white\"/>\n<path d=\"M124.286 215.734C124.177 216.213 123.861 216.376 123.491 216.213C123.229 216.105 122.903 216.05 122.587 216.05C119.605 216.05 116.994 218.074 116.461 221.164L114.013 235.024C113.958 235.395 113.751 235.558 113.371 235.558H110.227C109.856 235.558 109.748 235.395 109.802 235.024L113.796 212.319C113.85 211.948 114.058 211.786 114.437 211.786H117.048C117.419 211.786 117.527 211.948 117.473 212.319L117.103 214.505C116.994 215.093 117.473 215.355 117.907 214.876C119.669 212.906 121.693 211.786 123.346 211.786H124.521C124.846 211.786 124.945 212.003 124.891 212.373L124.304 215.734H124.286Z\" fill=\"white\"/>\n<path d=\"M144.062 223.623C144.007 223.994 143.845 224.156 143.474 224.156H129.885C129.515 224.156 129.298 224.319 129.244 224.689L128.819 227.192C128.34 230.065 130.256 232.415 133.084 232.415C134.891 232.415 136.924 231.348 138.36 229.379C138.622 229.117 138.839 229.008 139.11 229.162L141.667 230.598C141.983 230.761 141.983 230.969 141.776 231.294C140.872 232.523 139.806 233.688 138.415 234.547C136.869 235.505 134.954 236.092 132.442 236.092C126.687 236.092 123.705 232.415 124.609 227.192L125.837 220.099C126.687 215.04 131.06 211.254 136.815 211.254C142.571 211.254 145.607 214.985 144.703 220.099L144.062 223.614V223.623ZM136.174 214.886C132.867 214.886 130.581 217.235 130.048 220.108L129.939 220.696C129.885 220.958 130.156 221.012 130.418 221.012H139.797C140.167 221.012 140.384 220.849 140.438 220.479L140.547 219.837C141.026 217.118 139.219 214.877 136.174 214.877V214.886Z\" fill=\"white\"/>\n<path d=\"M165.966 235.034C165.912 235.404 165.704 235.567 165.325 235.567H162.768C162.397 235.567 162.289 235.404 162.343 235.034L162.614 233.543C162.722 232.956 162.189 232.748 161.71 233.173C159.795 234.88 157.771 235.567 156.434 235.567C150.678 235.567 147.642 231.89 148.546 226.667L149.612 220.65C150.516 215.427 155.097 211.804 160.111 211.804C161.71 211.804 163.472 212.446 164.538 214.099C164.855 214.578 165.388 214.316 165.496 213.729L167.466 202.534C167.574 202.164 167.728 202.001 168.107 202.001H171.252C171.622 202.001 171.785 202.164 171.676 202.534L165.975 235.043L165.966 235.034ZM159.994 215.418C157.111 215.418 154.347 217.768 153.814 220.641L152.747 226.658C152.269 229.486 154.238 231.881 157.066 231.881C159.894 231.881 162.713 229.486 163.192 226.658L164.258 220.641C164.737 217.813 162.822 215.418 159.994 215.418Z\" fill=\"white\"/>\n<path d=\"M202.745 226.664C201.841 231.886 197.468 235.564 191.713 235.564C190.384 235.564 188.568 234.868 187.285 233.215C186.915 232.79 186.436 232.998 186.328 233.585L186.065 235.022C186.011 235.392 185.803 235.555 185.424 235.555H182.813C182.442 235.555 182.334 235.392 182.388 235.022L188.089 202.513C188.198 202.142 188.351 201.98 188.731 201.98H191.875C192.246 201.98 192.408 202.142 192.3 202.513L190.33 213.653C190.222 214.241 190.701 214.448 191.179 214.024C192.941 212.424 194.911 211.783 196.456 211.783C201.416 211.783 204.714 215.406 203.811 220.628L202.745 226.646V226.664ZM195.281 215.415C192.399 215.415 189.634 217.764 189.101 220.637L188.035 226.655C187.556 229.483 189.526 231.877 192.354 231.877C195.182 231.877 198.055 229.483 198.534 226.655L199.6 220.637C200.079 217.809 198.11 215.415 195.281 215.415Z\" fill=\"white\"/>\n<path d=\"M225.508 238.593C224.55 244.033 220.656 248.08 214.422 248.08C211.44 248.08 209.516 247.177 208.296 245.894C207.6 245.144 207.121 244.24 206.751 243.337C206.642 243.021 206.751 242.75 207.121 242.587L210.157 241.205C210.473 241.042 210.69 241.15 210.853 241.421C211.603 243.337 213.247 244.403 215.063 244.403C217.946 244.403 220.71 242.108 221.243 239.181L222.201 233.796C222.31 233.208 221.777 232.946 221.298 233.425C219.861 234.862 218.208 235.558 216.608 235.558C210.853 235.558 207.817 231.88 208.721 226.658L211.278 212.319C211.332 211.948 211.54 211.786 211.919 211.786H215.063C215.434 211.786 215.542 211.948 215.488 212.319L212.931 226.658C212.398 229.54 214.422 231.88 217.25 231.88C220.557 231.88 223.005 229.106 223.43 226.658L225.987 212.319C226.041 211.948 226.249 211.786 226.629 211.786H229.719C230.089 211.786 230.197 211.948 230.143 212.319L225.508 238.593Z\" fill=\"white\"/>\n<path d=\"M2.18202 176.756H522.298C529.318 176.756 536.357 176.892 543.386 176.756C543.693 176.756 544.001 176.756 544.308 176.756C547.217 176.756 547.217 172.239 544.308 172.239H24.192C17.1715 172.239 10.1331 172.103 3.10362 172.239C2.79642 172.239 2.48922 172.239 2.18202 172.239C-0.72734 172.239 -0.72734 176.756 2.18202 176.756Z\" fill=\"#79AC41\"/>\n<path d=\"M24.0291 124.822C8.99441 124.822 4.64844 118.308 4.64844 106.372V96.4514C4.64844 94.2829 5.73267 93.0451 7.90114 93.0451H13.1777C15.3462 93.0451 16.4304 94.2829 16.4304 96.4514V106.228C16.4304 112.742 18.7525 114.91 24.0291 114.91C29.3057 114.91 31.4742 112.742 31.4742 106.228C31.4742 96.614 30.2363 95.837 24.6525 90.2532L12.8705 78.7784C7.28674 73.3482 4.65747 68.695 4.65747 55.5216C4.65747 43.5769 8.99441 37.0715 24.0381 37.0715C39.0819 37.0715 43.4188 43.586 43.4188 55.5216V65.4423C43.4188 67.6108 42.181 68.695 40.0035 68.695H34.8895C32.721 68.695 31.4742 67.6108 31.4742 65.4423V55.6752C31.4742 49.0071 29.1521 46.9923 24.0291 46.9923C18.9061 46.9923 16.4304 49.0071 16.4304 55.6752C16.4304 65.2887 17.6683 65.9031 23.2521 71.6405L35.0341 83.1153C40.6179 88.5455 43.4098 93.1896 43.4098 106.372C43.4098 118.317 38.9102 124.822 24.0291 124.822Z\" fill=\"white\"/>\n<path d=\"M58.4408 37.8336V15.0466C58.4408 12.8782 59.6786 11.7939 61.8561 11.7939H66.9701C69.1386 11.7939 70.3764 12.8782 70.3764 15.0466V37.8427H80.1435C82.312 37.8427 83.5498 38.9269 83.5498 41.0954V44.3481C83.5498 46.5165 82.312 47.7634 80.1435 47.7634H70.3764V103.737C70.3764 110.405 72.0841 114.127 79.5201 114.127H83.2426C85.4111 114.127 86.658 115.212 86.658 117.38V120.633C86.658 122.801 85.4201 124.048 83.2426 124.048H79.5201C63.0849 124.048 58.4318 116.919 58.4318 103.891V47.7634H51.7637C49.5953 47.7634 48.3574 46.5256 48.3574 44.3481V41.0954C48.3574 38.9269 49.5953 37.8427 51.7637 37.8427H58.4318L58.4408 37.8336Z\" fill=\"white\"/>\n<path d=\"M129.298 82.1901C129.298 84.5122 128.061 85.75 125.73 85.75H102.473V106.215C102.473 112.729 104.795 114.898 109.918 114.898C115.041 114.898 117.516 112.729 117.516 106.215V100.631C117.516 98.4626 118.601 97.3784 120.769 97.3784H126.046C128.214 97.3784 129.298 98.4626 129.298 100.631V106.368C129.298 118.313 124.952 124.819 109.918 124.819C94.8831 124.819 90.5371 118.304 90.5371 106.368V55.518C90.5371 43.5733 94.874 37.0679 109.918 37.0679C124.962 37.0679 129.298 43.5824 129.298 55.518V82.1901ZM102.473 75.9829H117.516V55.6716C117.516 49.0035 115.194 46.9887 109.918 46.9887C104.641 46.9887 102.473 49.0035 102.473 55.6716V75.9829Z\" fill=\"white\"/>\n<path d=\"M177.213 82.1901C177.213 84.5122 175.975 85.75 173.644 85.75H150.387V106.215C150.387 112.729 152.709 114.898 157.832 114.898C162.955 114.898 165.431 112.729 165.431 106.215V100.631C165.431 98.4626 166.515 97.3784 168.683 97.3784H173.96C176.128 97.3784 177.213 98.4626 177.213 100.631V106.368C177.213 118.313 172.867 124.819 157.832 124.819C142.797 124.819 138.451 118.304 138.451 106.368V55.518C138.451 43.5733 142.788 37.0679 157.832 37.0679C172.876 37.0679 177.213 43.5824 177.213 55.518V82.1901ZM150.387 75.9829H165.431V55.6716C165.431 49.0035 163.108 46.9887 157.832 46.9887C152.555 46.9887 150.387 49.0035 150.387 55.6716V75.9829Z\" fill=\"white\"/>\n<path d=\"M186.5 41.0925C186.5 38.924 187.738 37.8398 189.906 37.8398H195.02C197.189 37.8398 198.436 38.924 198.436 41.0925V43.1073C202.312 39.2312 207.742 37.0537 212.549 37.0537C219.37 37.0537 225.261 41.3997 225.261 51.3204V110.556C225.261 120.476 219.37 124.822 212.549 124.822C207.742 124.822 202.312 122.654 198.436 118.778V151.802C198.436 153.97 197.198 155.054 195.02 155.054H189.906C187.738 155.054 186.5 153.97 186.5 151.802V41.0925ZM213.479 55.9826C213.479 49.4682 211.618 47.2997 206.504 47.2997C201.39 47.2997 198.445 50.0916 198.445 56.606V105.297C198.445 111.812 201.237 114.45 206.504 114.45C211.772 114.45 213.479 112.435 213.479 105.767V55.9736V55.9826Z\" fill=\"white\"/>\n<path d=\"M288.518 102.028C288.518 116.756 283.242 124.824 264.638 124.824C246.034 124.824 240.758 116.765 240.758 102.028V91.0231C240.758 78.9339 243.703 70.8654 254.401 67.6127V66.8357C243.703 63.7366 240.758 55.6681 240.758 43.4253V33.8118C240.758 19.0842 246.034 11.0157 264.638 11.0157C283.242 11.0157 288.518 19.0752 288.518 33.8118V40.3262C288.518 42.4947 287.28 43.7325 285.112 43.7325H278.905C276.736 43.7325 275.489 42.4947 275.489 40.3262V33.8118C275.489 26.3667 273.475 21.8761 264.638 21.8761C255.802 21.8761 253.787 26.3757 253.787 33.8118V47.7622C253.787 56.5987 255.955 61.7127 266.653 61.7127H297.355C299.523 61.7127 300.608 62.9596 300.608 65.128V69.3113C300.608 71.4798 299.523 72.564 297.355 72.564H288.518V102.028ZM275.489 72.564H266.653C255.955 72.564 253.787 77.9943 253.787 86.6772V102.028C253.787 109.473 255.802 113.964 264.638 113.964C273.475 113.964 275.489 109.464 275.489 102.028V72.564Z\" fill=\"#79AC41\"/>\n<path d=\"M350.226 67.7608C350.226 69.9292 349.142 71.0135 346.973 71.0135H341.697C339.528 71.0135 338.444 69.9292 338.444 67.7608V55.6716C338.444 49.0035 336.113 46.9887 330.846 46.9887C325.578 46.9887 323.4 49.0035 323.4 55.6716V106.215C323.4 112.729 325.732 114.898 330.846 114.898C335.959 114.898 338.444 112.729 338.444 106.215V94.1167C338.444 91.9482 339.528 90.7013 341.697 90.7013H346.973C349.142 90.7013 350.226 91.9392 350.226 94.1167V106.368C350.226 118.313 345.889 124.819 330.846 124.819C315.802 124.819 311.465 118.304 311.465 106.368V55.518C311.465 43.5733 315.802 37.0679 330.846 37.0679C345.889 37.0679 350.226 43.5824 350.226 55.518V67.7698V67.7608Z\" fill=\"white\"/>\n<path d=\"M398.136 120.792C398.136 122.807 397.051 124.045 394.883 124.045H389.606C387.438 124.045 386.345 122.807 386.345 120.792V55.9729C386.345 49.4585 384.483 47.29 379.369 47.29C374.255 47.29 371.301 50.0729 371.301 56.5964V120.792C371.301 122.807 370.063 124.045 367.895 124.045H362.781C360.612 124.045 359.365 122.807 359.365 120.792V3.25209C359.365 1.08362 360.612 -0.000610352 362.781 -0.000610352H367.895C370.063 -0.000610352 371.301 1.08362 371.301 3.25209V43.1067C375.177 39.2306 380.607 37.0531 385.414 37.0531C392.236 37.0531 398.127 41.399 398.127 51.3198V120.783L398.136 120.792Z\" fill=\"white\"/>\n<path d=\"M446.192 82.1901C446.192 84.5122 444.945 85.75 442.623 85.75H419.366V106.215C419.366 112.729 421.688 114.898 426.811 114.898C431.934 114.898 434.41 112.729 434.41 106.215V100.631C434.41 98.4626 435.494 97.3784 437.662 97.3784H442.939C445.108 97.3784 446.201 98.4626 446.201 100.631V106.368C446.201 118.313 441.855 124.819 426.82 124.819C411.785 124.819 407.439 118.304 407.439 106.368V55.518C407.439 43.5733 411.776 37.0679 426.82 37.0679C441.864 37.0679 446.201 43.5824 446.201 55.518V82.1901H446.192ZM419.366 75.9829H434.41V55.6716C434.41 49.0035 432.079 46.9887 426.811 46.9887C421.544 46.9887 419.366 49.0035 419.366 55.6716V75.9829Z\" fill=\"white\"/>\n<path d=\"M482.469 75.6757V55.6716C482.469 49.0035 480.138 46.9887 474.871 46.9887C469.603 46.9887 467.435 49.0035 467.435 55.6716V62.3396C467.435 64.5081 466.197 65.5923 464.019 65.5923H458.896C456.728 65.5923 455.481 64.5081 455.481 62.3396V55.518C455.481 43.5733 459.827 37.0679 474.862 37.0679C489.896 37.0679 494.089 43.5824 494.242 55.518V120.798C494.242 122.813 493.158 124.051 490.99 124.051H485.713C483.545 124.051 482.451 122.813 482.451 120.798V118.783C478.422 122.659 472.991 124.837 468.185 124.837C461.363 124.837 455.463 120.491 455.463 110.57V94.1347C455.463 82.1991 459.809 75.6847 474.844 75.6847H482.442L482.469 75.6757ZM474.871 85.4428C469.757 85.4428 467.435 87.6113 467.435 94.1257V105.754C467.435 112.422 469.133 114.437 474.256 114.437C479.379 114.437 482.469 111.799 482.469 105.293V85.4428H474.871Z\" fill=\"white\"/>\n<path d=\"M503.547 41.0925C503.547 38.924 504.785 37.8398 506.953 37.8398H512.067C514.236 37.8398 515.473 38.924 515.473 41.0925V43.1073C519.35 39.2312 524.78 37.0537 529.587 37.0537C536.408 37.0537 542.308 41.3997 542.308 51.3204V110.556C542.308 120.476 536.417 124.822 529.587 124.822C524.78 124.822 519.35 122.654 515.473 118.778V151.802C515.473 153.97 514.236 155.054 512.067 155.054H506.953C504.785 155.054 503.547 153.97 503.547 151.802V41.0925ZM530.526 55.9826C530.526 49.4682 528.665 47.2997 523.542 47.2997C518.419 47.2997 515.482 50.0916 515.482 56.606V105.297C515.482 111.812 518.274 114.45 523.542 114.45C528.81 114.45 530.526 112.435 530.526 105.767V55.9736V55.9826Z\" fill=\"white\"/>\n<path d=\"M244.766 235.944V234.037C248.124 233.635 248.52 233.285 248.52 230.574V206.078C248.52 203.367 248.124 203.015 244.766 202.615V200.708H261.611C269.267 200.708 273.663 203.669 273.663 209.491C273.663 214.561 269.12 217.123 264.377 217.625C270.946 217.877 275.739 220.988 275.739 226.408C275.739 232.683 271.096 235.946 262.304 235.946H244.768L244.766 235.944ZM256.917 202.862V216.566H258.793C263.337 216.566 265.611 214.207 265.611 209.589C265.611 204.971 263.042 202.862 258.744 202.862H256.917ZM256.917 219.027V230.374C256.917 233.085 257.954 233.787 260.77 233.787H261.215C265.166 233.787 267.489 231.276 267.489 226.308C267.489 221.791 265.068 219.029 259.734 219.029H256.919L256.917 219.027Z\" fill=\"white\"/>\n<path d=\"M299.693 230.422C299.693 231.879 299.941 232.933 301.176 232.933C301.916 232.933 302.56 232.733 303.003 232.531L303.3 233.736C301.817 235.442 299.841 236.447 297.274 236.447C294.507 236.447 292.631 234.84 291.99 232.129C290.458 234.238 287.987 236.344 284.431 236.344C280.333 236.344 277.566 233.883 277.566 229.718C277.566 225.552 280.581 223.593 284.185 222.239L291.842 219.477V214.81C291.842 212.198 291.053 210.392 288.778 210.392C286.654 210.392 285.764 212.098 285.764 214.507C285.764 215.562 285.912 216.616 286.209 217.771L281.466 218.423C280.082 217.971 279.145 216.816 279.145 215.11C279.145 210.744 283.591 208.633 289.322 208.633C295.892 208.633 299.695 210.892 299.695 217.116V230.42L299.693 230.422ZM291.838 230.772V221.434L288.331 222.841C286.406 223.645 285.169 224.648 285.169 227.511C285.169 230.122 286.256 231.979 288.823 231.979C289.959 231.979 290.751 231.527 291.838 230.774V230.772Z\" fill=\"white\"/>\n<path d=\"M329.802 201.056C329.802 200.335 330.071 199.524 326.938 199.549V197.785L336.421 195.061H337.705L337.803 232.083C337.803 233.74 338.593 233.99 340.766 234.142V235.949H326.936V234.142C329.109 233.992 329.898 233.74 329.898 232.083L329.8 201.056H329.802ZM345.905 214.614C346.992 213.609 347.437 213.007 347.437 212.355C347.437 211.4 346.647 211.2 344.373 210.948V209.141H355.189V210.948C353.461 211.25 352.374 211.55 351.137 212.805L345.013 218.627L356.225 234.69V235.946H347.877L338.246 221.69L345.903 214.611L345.905 214.614Z\" fill=\"white\"/>\n<path d=\"M379.732 223.096C379.732 214.612 385.314 208.64 393.02 208.64C400.725 208.64 406.258 213.912 406.258 221.994C406.258 230.477 400.627 236.449 392.921 236.449C385.215 236.449 379.732 231.177 379.732 223.096ZM397.812 223.95C397.812 216.119 396.378 210.597 392.774 210.597C389.464 210.597 388.129 214.664 388.129 221.139C388.129 228.97 389.563 234.493 393.169 234.493C396.479 234.493 397.812 230.425 397.812 223.95Z\" fill=\"white\"/>\n<path d=\"M433.902 230.423C433.902 232.13 434.041 233.875 435.771 233.975L436.966 234.062V235.946H427.33L426.004 235.775L425.999 231.63C424.074 233.939 421.456 236.448 417.305 236.448C412.909 236.448 409.995 233.889 409.995 228.164V215.463C409.995 213.909 409.651 213.002 407.871 212.602L407.131 212.452V210.745L416.863 208.686H418.195L417.947 214.861V227.26C417.947 230.071 418.985 231.728 421.554 231.728C423.283 231.728 424.517 231.076 425.999 230.271V215.463C425.999 213.909 425.655 213.002 423.877 212.602L423.137 212.452V210.745L432.818 208.686H434.202L433.907 214.761V230.423H433.902Z\" fill=\"white\"/>\n<path d=\"M458.345 217.419C458.345 214.807 457.408 213.453 454.787 213.453C452.958 213.453 451.279 214.155 449.897 215.06V232.077C449.897 233.733 450.59 233.983 452.712 234.135V235.942H439.029V234.135C441.154 233.986 441.943 233.733 441.943 232.077V214.355L439.078 212.598V211.444L448.611 208.633H450.094L449.897 213.603C451.874 211.142 454.689 208.633 459.036 208.633C463.728 208.633 466.297 211.344 466.297 216.814V232.074C466.297 233.731 467.088 233.981 469.211 234.133V235.94H455.528V234.133C457.652 233.983 458.343 233.731 458.343 232.074V217.416L458.345 217.419Z\" fill=\"white\"/>\n<path d=\"M480.309 209.135H486.434V211.646H480.309V228.263C480.309 231.025 481.347 232.179 483.471 232.179C484.755 232.179 485.891 231.727 487.078 230.825L487.769 231.829C486.04 234.64 483.422 236.447 479.667 236.447C475.419 236.447 472.357 234.238 472.357 228.466V211.649H469.395V210.242C473.048 208.687 476.311 205.824 478.63 202.461H480.309V209.137V209.135Z\" fill=\"white\"/>\n<path d=\"M499.375 231.481C499.375 233.59 500.46 233.84 503.425 234.143V235.949H488.508V234.143C490.632 233.993 491.422 233.74 491.422 232.084V214.362L488.557 212.606V211.451L498.09 208.64H499.572L499.375 216.219C501.549 210.547 503.13 208.64 506.142 208.64C507.229 208.64 508.018 208.99 508.463 209.494V215.619H507.426C504.315 215.619 501.746 215.769 499.375 217.928V231.481Z\" fill=\"white\"/>\n<path d=\"M527.374 209.553V211.773L527.589 211.798C529.481 212.018 530.438 212.73 530.438 213.914C530.438 214.252 530.328 214.604 530.203 214.943L526.509 226.483L521.818 213.986C521.724 213.702 521.681 213.479 521.681 213.261C521.681 212.509 522.325 212.032 523.598 211.848L523.805 211.816V209.553H510.281V211.971L510.491 211.998C512.542 212.273 513.018 213.445 514.06 216.018C514.264 216.522 514.49 217.075 514.749 217.679L522.75 236.037L520.53 241.762C519.664 243.275 517.669 243.391 516.373 243.177C515.156 242.977 514.291 242.475 513.398 241.625L512.075 245.525C512.374 247.713 514.13 249 516.909 249C519.689 249 522.157 247.729 523.287 244.882L534.937 216.213C536.129 213.259 537.052 212.28 539.061 211.843L539.253 211.802V209.55H527.377L527.374 209.553Z\" fill=\"white\"/>\n<path d=\"M314.847 211.33C314.621 211.403 314.402 211.494 314.196 211.601C312.116 212.676 311.059 214.755 310.531 216.943C309.292 222.061 310.884 229.156 316.559 230.667C317.264 230.854 317.991 230.952 318.717 230.945C322.154 230.906 323.798 228.972 325.435 227.431L326.423 227.984C325.164 233.206 321.475 236.583 315.678 236.583C311.023 236.583 306.893 233.82 305.07 229.463C302.698 223.791 303.664 216.528 307.948 212.046C311.43 208.405 317.246 207.712 321.776 209.499C322.081 209.619 322.877 210.001 323.503 210.451C324.066 210.855 325.777 212.737 325.678 214.78C325.587 216.712 322.912 216.934 322.405 216.953C322.174 216.959 320.126 216.968 320.119 216.609C320.09 215.014 320.142 214.653 319.527 213.139C318.746 211.219 316.6 210.76 314.842 211.33H314.847Z\" fill=\"white\"/>\n<path d=\"M366.582 211.316C366.356 211.389 366.137 211.48 365.931 211.586C363.852 212.661 362.796 214.741 362.266 216.929C361.027 222.047 362.619 229.142 368.295 230.653C368.999 230.84 369.726 230.937 370.453 230.931C373.89 230.892 375.531 228.958 377.17 227.417L378.158 227.969C376.9 233.192 373.21 236.569 367.414 236.569C362.758 236.569 358.63 233.805 356.805 229.449C354.431 223.776 355.399 216.513 359.683 212.032C363.165 208.391 368.981 207.698 373.512 209.484C373.816 209.605 374.612 209.987 375.24 210.437C375.804 210.841 377.514 212.723 377.416 214.766C377.324 216.697 374.65 216.92 374.142 216.938C373.912 216.945 371.864 216.954 371.857 216.595C371.828 215 371.879 214.638 371.264 213.127C370.484 211.207 368.337 210.748 366.58 211.318L366.582 211.316Z\" fill=\"white\"/>\n</svg>\n";
const FILE_KEY = 'ioB3sP8LwBiTUPQN7jlF81';
const PAGE_NAME = 'SAC DS - 04 Components + Layouts';
const SEMANTIC_COLLECTION = 'VariableCollectionId:157:3';
const IMAGE_SOURCE_IDS = ['140:871', '140:579', '140:666', '140:667', '140:668', '140:872'];

async function sacContext(figma) {
  figma.ui.postMessage({status:'Loading brand fonts'});
  await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
  const variables = await figma.variables.getLocalVariablesAsync();
  const styles = await figma.getLocalTextStylesAsync();
  for (const s of styles) await figma.loadFontAsync(s.fontName);
  const variable = (name) => {
    const v = variables.find((item) => item.name === name && item.variableCollectionId === SEMANTIC_COLLECTION);
    if (!v) throw Error('Missing SAC semantic variable: ' + name);
    return v;
  };
  const style = (name) => {
    const s = styles.find((item) => item.name === 'SAC v1/' + name);
    if (!s) throw Error('Missing SAC text style: ' + name);
    return s;
  };
  for (const name of ['Display/L', 'Heading', 'Eyebrow', 'Body/Email', 'Body/Site', 'CTA', 'Documentation/Title', 'Documentation/Heading', 'Documentation/Body', 'Documentation/Label']) {
    await figma.loadFontAsync(style(name).fontName);
  }
  ['surface/cream', 'surface/ink', 'surface/orange', 'surface/green', 'text/ink', 'text/cream', 'text/white', 'text/orange', 'spacing/0', 'spacing/8', 'spacing/12', 'spacing/16', 'spacing/24', 'spacing/32', 'spacing/48', 'spacing/64', 'corner/0', 'corner/8', 'corner/16'].forEach(variable);
  const resolvedColor = (v) => {let value=Object.values(v.valuesByMode)[0];let count=0;while(value&&value.type==='VARIABLE_ALIAS'&&count++<8){const next=variables.find(v=>v.id===value.id);if(!next)throw Error('Missing alias target');value=Object.values(next.valuesByMode)[0];}return {r:value.r,g:value.g,b:value.b};};
  const paint = (name) => figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: resolvedColor(variable(name)) }, 'color', variable(name));
  const bindSpacing = (node, field, value) => node.setBoundVariable(field, variable('spacing/' + value));
  const bindRadius = (node, value) => {
    for (const field of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) node.setBoundVariable(field, variable('corner/' + value));
  };
  const layout = (node, options = {}) => {
    const { direction = 'VERTICAL', padding = 0, gap = 0, fill = null } = options;
    node.layoutMode = direction;
    node.primaryAxisSizingMode = 'AUTO';
    node.counterAxisSizingMode = 'AUTO';
    node.primaryAxisAlignItems = 'MIN';
    node.counterAxisAlignItems = 'MIN';
    node.fills = fill ? [paint(fill)] : [];
    node.strokes = [];
    node.clipsContent = false;
    for (const field of ['paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight']) bindSpacing(node, field, padding);
    bindSpacing(node, 'itemSpacing', gap);
    bindRadius(node, 0);
    return node;
  };
  const text = async (name, content, styleName, tone = 'Ink', width = null) => {
    const node = figma.createText();
    node.name = name;
    await node.setTextStyleIdAsync(style(styleName).id);
    node.characters = content;
    node.fills = [paint('text/' + tone.toLowerCase())];
    if (width) {
      node.resize(width, 1);
      node.textAutoResize = 'HEIGHT';
    } else {
      node.textAutoResize = 'WIDTH_AND_HEIGHT';
    }
    return node;
  };
  return { figma, variables, styles, variable, style, paint, resolvedColor, bindSpacing, bindRadius, layout, text };
}

function propKey(owner, label) {
  const definitions = owner.type === 'INSTANCE' ? owner.componentProperties : (owner.parent.type === 'COMPONENT_SET' ? owner.parent.componentPropertyDefinitions : owner.componentPropertyDefinitions);
  const key = Object.keys(definitions).find((item) => item.split('#')[0] === label);
  if (!key) throw Error('Missing property ' + label + ' on ' + owner.name);
  return key;
}

function setProps(instance, values) {
  const props = {};
  for (const [label, value] of Object.entries(values)) props[propKey(instance, label)] = value;
  instance.setProperties(props);
}

function variantInstance(set, variants = {}, props = {}) {
  const master = set.children.find((child) => Object.entries(variants).every(([k, v]) => child.variantProperties[k] === v));
  if (!master) throw Error('No matching variant in ' + set.name + ' for ' + JSON.stringify(variants));
  const instance = master.createInstance();
  if (Object.keys(props).length) setProps(instance, props);
  return instance;
}

async function findImagePaint(figma, fallbackColor) {
  for (const id of IMAGE_SOURCE_IDS) {
    const node = await figma.getNodeByIdAsync(id);
    const paint = node && Array.isArray(node.fills) && node.fills.find((fill) => fill.type === 'IMAGE');
    if (paint) return paint;
  }
  throw Error('Approved image source is unavailable');
}

async function makeSet(ctx, page, name, axes, build, configure, description, x, y) {
  const existing = page.findOne((node) => node.type === 'COMPONENT_SET' && node.name === name);
  if (existing) return existing;
  const keys = Object.keys(axes);
  const combos = keys.reduce((acc, key) => acc.flatMap((combo) => axes[key].map((value) => ({ ...combo, [key]: value }))), [{}]);
  figma.ui.postMessage({status:'Building '+name});
  const base = ctx.layout(figma.createComponent(), { direction: 'VERTICAL', gap: 8 });
  base.name = 'Building ' + name;
  await build(base);
  const variants = [];
  for (const combo of combos) {
    const component = variants.length ? base.clone() : base;
    component.name = keys.map((key) => key + '=' + combo[key]).join(', ');
    await configure(component, combo);
    page.appendChild(component);
    variants.push(component);
  }
  const set = figma.combineAsVariants(variants, page);
  set.name = name;
  set.description = description;
  set.fills = [];
  set.strokes = [];
  const cols = Math.min(4, axes[keys[keys.length - 1]].length || 1);
  const width = Math.max(...variants.map((node) => node.width)) + 72;
  const height = Math.max(...variants.map((node) => node.height)) + 72;
  variants.forEach((node, index) => {
    node.x = 32 + (index % cols) * width;
    node.y = 32 + Math.floor(index / cols) * height;
  });
  set.resizeWithoutConstraints(cols * width + 32, Math.ceil(variants.length / cols) * height + 32);
  set.x = 80;
  set.y = Math.max(0, ...page.children.filter(n => n.type === 'COMPONENT_SET' && n.id !== set.id).map(n => n.y + n.height)) + 180;
  if (ctx.singleStep) throw { builtSet: set.id, name: set.name, variants: set.children.length };
  return set;
}

function exposeText(component, node, label, showLabel = null) {
  const textKey = component.addComponentProperty(label, 'TEXT', node.characters);
  node.componentPropertyReferences = { characters: textKey };
  if (showLabel) node.componentPropertyReferences = { characters: textKey, visible: component.addComponentProperty(showLabel, 'BOOLEAN', true) };
}

function rootInstances(root) { const out=[]; const visit=n=>{if(n.type==='INSTANCE'){out.push(n);return;}if('children' in n)for(const c of n.children)visit(c);};for(const c of root.children)visit(c);return out;}

function exposeInstance(component, node, showLabel = null) {
  if (node.type === 'INSTANCE') node.isExposedInstance = true;
  if (showLabel) node.componentPropertyReferences = { visible: component.addComponentProperty(showLabel, 'BOOLEAN', true) };
}

async function scanComponentSets(figma, targetPage) {
  const sets = [];
  for (const candidate of figma.root.children) {
    if (!['SAC DS · 02 Offer Amount', 'SAC DS · 03 Graphics', PAGE_NAME].includes(candidate.name)) continue;
    await figma.setCurrentPageAsync(candidate);
    sets.push(...candidate.children.filter((node) => node.type === 'COMPONENT_SET'));
  }
  await figma.setCurrentPageAsync(targetPage);
  return sets;
}

function cleanupPartialRun(page) {
  for (const node of [...page.children]) {
    if (node.type === 'COMPONENT_SET') continue;
    if (node.name === 'Remaining system / Review') continue;
    if (node.name.startsWith('Validation summary - ')) node.remove();
    else if (node.name.startsWith('Build marker')) node.remove();
    else if (node.name === 'Component' || node.name === 'Text') node.remove();
  }
}

async function buildRemaining(ctx, page, allSets) {
  const sets = {};
  const amountSet = allSets.find((node) => node.name === 'SC/v1/Offer/Amount');
  if (!amountSet) throw Error('Offer amount set is required before remaining system');
  const graphicSets = allSets.filter((node) => node.name.startsWith('SC/v1/Graphic/'));
  const graphic = (suffix) => graphicSets.find((set) => set.name.endsWith('/' + suffix)) || graphicSets[0];
  const imagePaint = await findImagePaint(ctx.figma);

  sets.Copy = await makeSet(ctx, page, 'SC/v1/Offer/Copy', { Role: ['Prefix', 'Suffix', 'Qualifier', 'Date', 'Support'], Tone: ['Ink', 'Cream'] }, async (c) => {
    const t = await ctx.text('Text', 'Extra', 'Eyebrow', 'Ink', 560);
    c.appendChild(t);
    exposeText(c, t, 'Text');
  }, async (c, p) => {
    const roleStyle = { Prefix: 'Eyebrow', Suffix: 'Heading', Qualifier: 'Heading', Date: 'Body/Site', Support: 'Body/Email' }[p.Role];
    const t = c.findOne((node) => node.type === 'TEXT' && node.name === 'Text');
    await t.setTextStyleIdAsync(ctx.style(roleStyle).id);
    t.fills = [ctx.paint('text/' + p.Tone.toLowerCase())];
    t.textAlignHorizontal = 'LEFT';
    if(['Prefix','Suffix'].includes(p.Role)) t.textAutoResize='WIDTH_AND_HEIGHT';
    else {t.resize(560,1);t.textAutoResize='HEIGHT';}
  }, 'Editable offer copy roles. Role governs hierarchy; Tone governs semantic color. Used by lockups, promo messages, email/site modules, and copy generation.', 80, 80);

  sets.Coupon = await makeSet(ctx, page, 'SC/v1/Promo/Coupon', { Layout: ['Inline', 'Stacked'], Tone: ['Ink', 'Cream'] }, async (c) => {
    const prefix = await ctx.text('Prefix', 'Use Code:', 'Body/Site');
    const code = await ctx.text('Code', 'CHILLY20', 'CTA');
    c.appendChild(prefix);
    c.appendChild(code);
    exposeText(c, prefix, 'Prefix', 'Show prefix');
    exposeText(c, code, 'Code');
  }, async (c, p) => {
    c.layoutMode = p.Layout === 'Inline' ? 'HORIZONTAL' : 'VERTICAL';
    c.counterAxisAlignItems = p.Layout === 'Inline' ? 'BASELINE' : 'MIN';
    ctx.bindSpacing(c, 'itemSpacing', p.Layout === 'Inline' ? 8 : 4);
    for (const t of c.findAll((node) => node.type === 'TEXT')) t.fills = [ctx.paint('text/' + p.Tone.toLowerCase())];
  }, 'Coupon component with editable prefix/code, prefix visibility, inline/stacked layout, and tone. Coupon logic itself stays outside the artwork layer.', 1760, 80);

  sets.Urgency = await makeSet(ctx, page, 'SC/v1/Promo/Urgency', { Treatment: ['PlainInk', 'PlainCream', 'OrangeRibbon', 'GreenRibbon'] }, async (c) => {
    const label = await ctx.text('Label', 'Ends Today', 'Eyebrow');
    c.appendChild(label);
    exposeText(c, label, 'Label');
  }, async (c, p) => {
    const ribbon = p.Treatment.endsWith('Ribbon');
    c.fills = ribbon ? [ctx.paint(p.Treatment === 'OrangeRibbon' ? 'surface/orange' : 'surface/green')] : [];
    for (const side of ['paddingLeft', 'paddingRight']) ctx.bindSpacing(c, side, ribbon ? 24 : 0);
    for (const side of ['paddingTop', 'paddingBottom']) ctx.bindSpacing(c, side, ribbon ? 12 : 0);
    c.children[0].fills = [ctx.paint(p.Treatment === 'PlainCream' ? 'text/cream' : 'text/ink')];
  }, 'Editable phase and urgency phrase. Treatments encode visual emphasis, not fixed launch/end wording.', 3120, 80);

  sets.CTA = await makeSet(ctx, page, 'SC/v1/Promo/CTA', { Treatment: ['Ink', 'Orange', 'Cream'] }, async (c) => {
    c.layoutMode = 'HORIZONTAL';
    c.counterAxisAlignItems = 'CENTER';
    const label = await ctx.text('Label', 'Shop Extra 20% Off', 'CTA');
    c.appendChild(label);
    exposeText(c, label, 'Label');
    if (graphic('arrow-01')) {
      const icon = variantInstance(graphic('arrow-01'), { Color: 'Cream' });
      icon.name = 'Icon';
      icon.rescale(42 / icon.width);
      c.appendChild(icon);
      exposeInstance(c, icon, 'Show icon');
    }
  }, async (c, p) => {
    for (const side of ['paddingLeft', 'paddingRight']) ctx.bindSpacing(c, side, 32);
    for (const side of ['paddingTop', 'paddingBottom']) ctx.bindSpacing(c, side, 16);
    c.fills = [ctx.paint('surface/' + p.Treatment.toLowerCase())];
    const ink = p.Treatment === 'Ink';
    const icon = c.findOne(n=>n.type==='INSTANCE' && n.name==='Icon');
    if(icon) setProps(icon, {Color:ink?'Cream':'Ink'});
    c.findAll((node) => node.type === 'TEXT').forEach((t) => { t.fills = [ctx.paint(ink ? 'text/cream' : 'text/ink')]; });
  }, 'Artwork CTA with editable label and optional graphic arrow. Treatment is visual only; web interaction states are not implied.', 80, 760);

  sets.Lockup = await makeSet(ctx, page, 'SC/v1/Offer/Lockup', { Layout: ['Stacked', 'Inline'], Tone: ['Ink', 'Cream'] }, async (c) => {
    const prefix = variantInstance(sets.Copy, { Role: 'Prefix', Tone: 'Ink' }, { Text: 'Extra' });
    prefix.name = 'Prefix';
    c.appendChild(prefix);
    exposeInstance(c, prefix, 'Show prefix');
    const row = ctx.layout(figma.createFrame(), { direction: 'HORIZONTAL', gap: 16 });
    row.name = 'Offer Row';
    row.counterAxisAlignItems = 'BASELINE';
    c.appendChild(row);
    const amount = variantInstance(amountSet, { Size: 'XL', Tone: 'Ink' }, { Value: '20', Unit: '%', 'Show unit': true });
    amount.name = 'Amount';
    row.appendChild(amount);
    exposeInstance(c, amount);
    const suffix = variantInstance(sets.Copy, { Role: 'Suffix', Tone: 'Ink' }, { Text: 'Off' });
    suffix.name = 'Suffix';
    row.appendChild(suffix);
    exposeInstance(c, suffix);
    const qualifier = variantInstance(sets.Copy, { Role: 'Qualifier', Tone: 'Ink' }, { Text: 'Select Fall Gear' });
    qualifier.name = 'Qualifier';
    c.appendChild(qualifier);
    exposeInstance(c, qualifier, 'Show qualifier');
  }, async (c, p) => {
    ctx.bindSpacing(c,'itemSpacing',16);
    c.counterAxisAlignItems = p.Layout === 'Inline' ? 'CENTER' : 'MIN';
    const prefix = c.findOne((node) => node.name === 'Prefix');
    const row = c.findOne((node) => node.name === 'Offer Row');
    if (p.Layout === 'Inline') row.insertChild(0, prefix);
    else c.insertChild(0, prefix);
    for (const inst of rootInstances(c)) {
      if (Object.keys(inst.componentProperties || {}).some((key) => key.split('#')[0] === 'Tone')) setProps(inst, { Tone: p.Tone });
    }
    setProps(c.findOne((node) => node.name === 'Amount'), { Size: p.Layout === 'Inline' ? 'L' : 'XL', Tone: p.Tone });
  }, 'Nested offer structure: prefix, amount, suffix, qualifier. Each part is independently editable and exposed for future Code Connect mapping.', 1760, 760);

  sets.Message = await makeSet(ctx, page, 'SC/v1/Promo/Message', { Align: ['Left', 'Center'], Tone: ['Ink', 'Cream'] }, async (c) => {
    const urgency = variantInstance(sets.Urgency, { Treatment: 'OrangeRibbon' }, { Label: 'Ends Today' });
    urgency.name = 'Urgency';
    c.appendChild(urgency);
    exposeInstance(c, urgency, 'Show urgency');
    const offer = variantInstance(sets.Lockup, { Layout: 'Stacked', Tone: 'Ink' });
    offer.name = 'Offer';
    c.appendChild(offer);
    exposeInstance(c, offer);
    const support = variantInstance(sets.Copy, { Role: 'Support', Tone: 'Ink' }, { Text: 'Cooler days. Better gear. Get ready for whatever comes next.' });
    support.name = 'Support';
    c.appendChild(support);
    exposeInstance(c, support, 'Show support');
    const coupon = variantInstance(sets.Coupon, { Layout: 'Inline', Tone: 'Ink' }, { Code: 'CHILLY20' });
    coupon.name = 'Coupon';
    c.appendChild(coupon);
    exposeInstance(c, coupon, 'Show coupon');
    const dates = variantInstance(sets.Copy, { Role: 'Date', Tone: 'Ink' }, { Text: 'October 2-5' });
    dates.name = 'Dates';
    c.appendChild(dates);
    exposeInstance(c, dates, 'Show dates');
    const cta = variantInstance(sets.CTA, { Treatment: 'Ink' });
    cta.name = 'CTA';
    c.appendChild(cta);
    exposeInstance(c, cta, 'Show CTA');
  }, async (c, p) => {
    ctx.bindSpacing(c, 'itemSpacing', 24);
    c.counterAxisAlignItems = p.Align === 'Center' ? 'CENTER' : 'MIN';
    for (const inst of rootInstances(c)) {
      if (Object.keys(inst.componentProperties || {}).some((key) => key.split('#')[0] === 'Tone')) setProps(inst, { Tone: p.Tone });
    }
    setProps(c.findOne(n=>n.name==='CTA'), {Treatment: p.Tone === 'Cream' ? 'Cream' : 'Ink'});
    c.findAll((node) => node.type === 'TEXT').forEach((t) => { t.textAlignHorizontal = p.Align === 'Center' ? 'CENTER' : 'LEFT'; });
  }, 'Full promo message module: urgency, offer, support, coupon, dates, CTA. Optional nested modules close layout gaps when hidden.', 3120, 760);

  // Shared layout utilities: text wraps; related items stay in auto-layout.
  const fit = (node, width, height=1e6) => { const ratio=Math.min(width/node.width,height/node.height); if(ratio!==1) node.rescale(ratio); return node; };
  const pad = (node, value) => ['paddingTop','paddingBottom','paddingLeft','paddingRight'].forEach(k=>ctx.bindSpacing(node,k,value));
  const fixed = (node,w,h) => {node.resize(w,h);node.primaryAxisSizingMode='FIXED';node.counterAxisSizingMode='FIXED';};
  const visibility = (node, label, visible) => {setProps(node,{[label]:visible});};
  const slot = async (c,name,text,style='Body/Email',width=560) => {const t=await ctx.text(name,text,style,'Ink',width);c.appendChild(t);exposeText(c,t,name);return t;};
  const nested = (c,set,variants,name,optional=false) => {const i=variantInstance(set,variants);i.name=name;c.appendChild(i);exposeInstance(c,i,optional?'Show '+name:null);return i;};
  const showOnly = (node, names) => { for(const c of node.children) c.visible=names.includes(c.name); };

  sets.Logo = await makeSet(ctx,page,'SC/v1/Brand/Logo',{Tone:['Ink','Cream'],Size:['Small','Large']},async c=>{
    const logo=figma.createNodeFromSvg(LOGO_SVG);logo.name='Approved SAC artwork';c.appendChild(logo);
  },async(c,p)=>{const logo=c.children[0];fit(logo,p.Size==='Small'?180:300);for(const n of logo.findAll(n=>'fills' in n)){if(Array.isArray(n.fills)&&n.fills.length)n.fills=[ctx.paint('graphic/'+p.Tone.toLowerCase())];}},'Exact SAC logo SVG from SAC Style Guide 2. Preserve proportions and clear space; never generate or redraw the brand mark.',0,0);

  sets.Divider=await makeSet(ctx,page,'SC/v1/Utility/Divider',{Treatment:['Rule','Brush','TornPaper'],Tone:['Ink','Cream']},async c=>{
    const line=figma.createRectangle();line.name='Rule';line.resize(600,2);c.appendChild(line);
    nested(c,graphic('brush-strip'),{Color:'Ink'},'Brush');nested(c,graphic('torn-paper-wide'),{Color:'Ink'},'TornPaper');
  },async(c,p)=>{showOnly(c,[p.Treatment]);c.children[0].fills=[ctx.paint('graphic/'+p.Tone.toLowerCase())];for(const i of c.children.filter(n=>n.type==='INSTANCE')){setProps(i,{Color:p.Tone});fit(i,600,60);}},'Separate semantic regions. Use rule for quiet separation; brush and torn-paper for intentional editorial rhythm. Source vectors remain editable.',0,0);

  sets.ImageAsset = await makeSet(ctx,page,'SC/v1/Image/Asset',{Fit:['Fill','Contain'],Tone:['Photo','Tinted']},async c=>{
    const photo=figma.createRectangle();photo.name='Image Fill';photo.resize(420,300);c.appendChild(photo);
    const overlay=figma.createRectangle();overlay.name='Contrast overlay';c.appendChild(overlay);overlay.layoutPositioning='ABSOLUTE';overlay.resize(420,300);overlay.x=0;overlay.y=0;overlay.fills=[ctx.paint('surface/ink')];overlay.opacity=.3;
  },async(c,p)=>{fixed(c,420,300);c.clipsContent=true;c.children[0].fills=[{...imagePaint,scaleMode:p.Fit==='Contain'?'FIT':'FILL'}];c.children[1].visible=p.Tone==='Tinted';},'Replace image fill with approved gallery photography or supplied product cutout. Fill crops; Contain preserves complete subject. Tinted uses a separate editable contrast overlay. Source exemplar: Fern Forest Trail, SAC gallery.',0,0);

  const stepped=allSets.find(n=>n.name==='SC/v1/Image/SteppedWindow');
  if(!stepped)throw Error('Source stepped window required');
  sets.ImageWindow = await makeSet(ctx,page,'SC/v1/Image/Window',{Shape:['Rectangle','Rounded','Stepped'],Treatment:['Plain','Graphic']},async c=>{
    nested(c,sets.ImageAsset,{Fit:'Fill',Tone:'Photo'},'Photo');
    nested(c,stepped,{Outline:'Green'},'Stepped Photo');
  },async(c,p)=>{
    fixed(c,420,300);c.counterAxisAlignItems='CENTER';c.primaryAxisAlignItems='CENTER';c.clipsContent=true;
    const photo=c.children[0],step=c.children[1];photo.visible=p.Shape!=='Stepped';step.visible=p.Shape==='Stepped';
    ctx.bindRadius(photo,p.Shape==='Rounded'?16:0);photo.clipsContent=true;
    photo.strokes=p.Treatment==='Graphic'?[ctx.paint('graphic/green')]:[];photo.strokeWeight=4;photo.strokeAlign='INSIDE';
    setProps(step,{Outline:p.Treatment==='Graphic'?'Green':'None'});fit(step,420,292);
  },'Rectangle and rounded crops plus the exact CHILLY20 stepped vector silhouette. Shape changes actual photo geometry. Graphic treatment adds a green contour. Preserve subject at crop focal anchor.',0,0);

  sets.Tile = await makeSet(ctx,page,'SC/v1/Tile',{Kind:['Category','Brand','Product'],Treatment:['Photo','AssetSlot','Dark']},async c=>{
    nested(c,sets.ImageWindow,{Shape:'Rectangle',Treatment:'Plain'},'Visual');
    const holder=ctx.layout(figma.createFrame(),{direction:'VERTICAL',padding:24,gap:8,fill:'surface/cream'});holder.name='Asset slot';fixed(holder,312,210);holder.counterAxisAlignItems='CENTER';holder.primaryAxisAlignItems='CENTER';c.appendChild(holder);
    const hint=await ctx.text('Asset instructions','Approved logo / product cutout','Documentation/Label','Ink',260);hint.textAlignHorizontal='CENTER';holder.appendChild(hint);
    const label=await slot(c,'Label','Camp Gear','Heading',312);const support=await slot(c,'Support','Extra 20% Off','Body/Site',312);support.componentPropertyReferences={...support.componentPropertyReferences,visible:c.addComponentProperty('Show support','BOOLEAN',true)};
  },async(c,p)=>{
    pad(c,24);ctx.bindSpacing(c,'itemSpacing',16);c.resize(360,400);c.counterAxisSizingMode='FIXED';c.primaryAxisSizingMode='AUTO';
    c.fills=[ctx.paint(p.Treatment==='Dark'?'surface/ink':'surface/cream')];
    const photo=c.findOne(n=>n.name==='Visual'),holder=c.findOne(n=>n.name==='Asset slot');
    const useSlot=p.Kind!=='Category'||p.Treatment==='AssetSlot';photo.visible=!useSlot;holder.visible=useSlot;fit(photo,312,224);
    for(const t of c.children.filter(n=>n.type==='TEXT'))t.fills=[ctx.paint(p.Treatment==='Dark'?'text/cream':'text/ink')];
    holder.findOne(n=>n.name==='Asset instructions').characters=p.Kind==='Brand'?'Approved brand logo':p.Kind==='Product'?'Product cutout / SKU image':'Category product cutout';
  },'Category / brand / product card with independent label, support and visual. AssetSlot is an explicit empty slot for supplied PNG/SVG artwork, never a fabricated brand/product image. Photo is a category exemplar. Swap the exposed Visual instance or replace slot contents.',0,0);

  sets.Badge=await makeSet(ctx,page,'SC/v1/Badge',{Context:['PLP','PDP','CPLP'],Tone:['Ink','Orange']},async c=>{
    await slot(c,'Label','Extra 20% Off','CTA',460);
    await slot(c,'Redemption','Code: CHILLY20 · October 2–5','Body/Site',460);
  },async(c,p)=>{pad(c,p.Context==='PLP'?12:16);ctx.bindSpacing(c,'itemSpacing',8);c.fills=[ctx.paint('surface/'+p.Tone.toLowerCase())];for(const t of c.children){t.fills=[ctx.paint(p.Tone==='Ink'?'text/cream':'text/ink')];t.resize(p.Context==='PDP'?600:p.Context==='CPLP'?420:340,1);t.textAutoResize='HEIGHT';}},'Editable offer + redemption/date badging for PLP/PDP/CPLP. Compact hierarchy, token colors and padding; eligibility is supplied by the brief/cart system.',0,0);

  sets.Grid=await makeSet(ctx,page,'SC/v1/Grid',{Content:['Categories','Brands','Products'],Columns:['2','3','6']},async c=>{
    await slot(c,'Heading','Featured Categories','Heading',1080);
    const rows=ctx.layout(figma.createFrame(),{gap:24});rows.name='Tile Rows';c.appendChild(rows);
    nested(c,sets.CTA,{Treatment:'Ink'},'CTA');
  },async(c,p)=>{
    ctx.bindSpacing(c,'itemSpacing',32);c.counterAxisAlignItems='CENTER';const rows=c.findOne(n=>n.name==='Tile Rows');while(rows.children.length)rows.children[0].remove();
    const labels=p.Content==='Categories'?["Men’s Clothing","Women’s Clothing","Camp Gear","Ski Gear","Snowboard Gear","Footwear"]:p.Content==='Brands'?['The North Face','Patagonia','Rab','Mountain Hardwear']:['Your Top Pick 01','Your Top Pick 02','Your Top Pick 03','Your Top Pick 04'];
    const cols=Number(p.Columns),w=(1080-24*(cols-1))/cols;
    for(let k=0;k<labels.length;k+=cols){const row=ctx.layout(figma.createFrame(),{direction:'HORIZONTAL',gap:24});row.name='Row '+(k/cols+1);rows.appendChild(row);
      for(let i=k;i<Math.min(k+cols,labels.length);i++){const tile=variantInstance(sets.Tile,{Kind:p.Content==='Brands'?'Brand':p.Content==='Products'?'Product':'Category',Treatment:'AssetSlot'},{Label:labels[i],'Show support':p.Content==='Products'});tile.name='Item '+(i+1);row.appendChild(tile);fit(tile,w);exposeInstance(c,tile);}}
    c.findOne(n=>n.name==='Heading').characters=p.Content==='Brands'?'Extra 20% Off Top Brands':p.Content==='Products'?'Extra 20% Off Your Top Picks':'Shop By Category';setProps(c.findOne(n=>n.name==='CTA'),{Label:'Shop All'});
  },'Repeated content grid: all six category slots, four brand slots, or four product recommendations. Column choice changes wrapping, never drops items. SKU/logo images are supplied content; nested tiles expose text and image edits.',0,0);

  sets.Composition=await makeSet(ctx,page,'SC/v1/Layout/Composition',{Direction:['Collage','PhotoLed','GraphicLed'],Tone:['Ink','Cream']},async c=>{
    nested(c,sets.Message,{Align:'Left',Tone:'Ink'},'Message');nested(c,sets.ImageWindow,{Shape:'Stepped',Treatment:'Graphic'},'Image');
    nested(c,graphic('circle-1'),{Color:'Orange'},'Emphasis');
    nested(c,graphic('arrow-01'),{Color:'Ink'},'Pointer');
  },async(c,p)=>{
    pad(c,48);ctx.bindSpacing(c,'itemSpacing',48);c.layoutMode=p.Direction==='Collage'?'HORIZONTAL':'VERTICAL';c.counterAxisAlignItems='CENTER';c.primaryAxisAlignItems='CENTER';fixed(c,1200,1000);
    c.fills=[ctx.paint(p.Tone==='Cream'?'surface/ink':'surface/cream')];
    const msg=c.children[0],photo=c.children[1],emphasis=c.children[2],pointer=c.children[3];
    setProps(msg,{Tone:p.Tone,Align:p.Direction==='Collage'?'Left':'Center'});fit(msg,p.Direction==='Collage'?560:760,p.Direction==='PhotoLed'?480:680);
    photo.visible=p.Direction!=='GraphicLed';setProps(photo,{Shape:p.Direction==='Collage'?'Stepped':'Rectangle',Treatment:p.Direction==='Collage'?'Graphic':'Plain'});fit(photo,p.Direction==='Collage'?480:800,p.Direction==='Collage'?740:300);
    emphasis.visible=p.Direction==='GraphicLed';pointer.visible=p.Direction==='Collage';
    for(const n of [emphasis,pointer])n.layoutPositioning='ABSOLUTE';
    const boundsIn=(n)=>{let x=0,y=0;const w=n.width,h=n.height;while(n&&n.id!==c.id){x+=n.x;y+=n.y;n=n.parent;}return {x,y,w,h};};
    const target=boundsIn(msg.findOne(n=>n.name==='Amount'));
    fit(emphasis,target.w*1.35);emphasis.x=target.x+(target.w-emphasis.width)/2;emphasis.y=target.y+(target.h-emphasis.height)/2;
    const action=boundsIn(msg.findOne(n=>n.name==='CTA'));
    fit(pointer,100,100);pointer.x=Math.min(1060,action.x+action.w+16);pointer.y=Math.max(48,action.y-pointer.height+28);setProps(pointer,{Color:p.Tone});

  },'Reusable composition grammar grounded in Wk35–36 collage, Wk33 photo-led, and gallery graphic-led references. Slots remain editable; graphic positions are reviewable anchors. Change hierarchy, crop, spacing and graphic relationships for new iterations; do not treat these as fixed campaign finals.',0,0);

  sets.SiteModule=await makeSet(ctx,page,'SC/v1/Channel/Site Module',{Placement:['Hero','GT','CB','CPLP'],State:['Launch','EndsToday']},async c=>{
    nested(c,sets.Composition,{Direction:'Collage',Tone:'Ink'},'Composition');
    const strip=ctx.layout(figma.createFrame(),{direction:'HORIZONTAL',gap:32});strip.name='Compact content';strip.counterAxisAlignItems='CENTER';c.appendChild(strip);
    const copy=ctx.layout(figma.createFrame(),{gap:8});copy.name='Offer and redemption';strip.appendChild(copy);
    const headline=await ctx.text('Headline','Extra 20% Off Select Fall Gear','Heading','Ink',790);copy.appendChild(headline);exposeText(c,headline,'Headline');
    const redemption=await ctx.text('Code and dates','Use Code CHILLY20 · October 2–5','Body/Site','Ink',790);copy.appendChild(redemption);exposeText(c,redemption,'Code and dates');
    const cta=variantInstance(sets.CTA,{Treatment:'Ink'},{Label:'Shop Now'});cta.name='CTA';strip.appendChild(cta);exposeInstance(c,cta);
    nested(c,sets.Urgency,{Treatment:'PlainInk'},'Urgency');
  },async(c,p)=>{
    const sizes={Hero:[1440,920],GT:[1414,164],CB:[1414,239],CPLP:[720,480]};fixed(c,...sizes[p.Placement]);pad(c,p.Placement==='GT'?16:32);ctx.bindSpacing(c,'itemSpacing',12);c.fills=[ctx.paint('surface/cream')];c.counterAxisAlignItems='CENTER';c.primaryAxisAlignItems='CENTER';
    const comp=c.children[0],strip=c.children[1],urgency=c.children[2];comp.visible=p.Placement==='Hero';strip.visible=!comp.visible;urgency.visible=p.State==='EndsToday'&&p.Placement!=='Hero';setProps(urgency,{Label:'Ends Today'});
    fit(comp,1376,856);strip.layoutMode=p.Placement==='CPLP'?'VERTICAL':'HORIZONTAL';
    const copy=strip.children[0];for(const t of copy.children){t.resize(p.Placement==='CPLP'?640:790,1);t.textAutoResize='HEIGHT';}
    if(p.Placement==='GT'){const title=copy.children[0];await title.setTextStyleIdAsync(ctx.style('CTA').id);}else await copy.children[0].setTextStyleIdAsync(ctx.style('Heading').id);
    const message=comp.findOne(n=>n.name==='Message');setProps(message,{'Show urgency':p.State==='EndsToday'});setProps(message.findOne(n=>n.name==='Urgency'),{Label:'Ends Today'});
  },'Site content system with a composed hero and deliberately compact GT/CB. Hero 1440×920, GT 1414×164, CB 1414×239 are observed reference formats. CPLP 720×480 is a provisional template. Explicit copy, coupon, dates and urgency slots; no full hero squeezed into a strip.',0,0);

  sets.EmailModule=await makeSet(ctx,page,'SC/v1/Channel/Email Module',{Section:['Hero','CategoryGrid','BrandGrid','ProductRecs'],Phase:['Launch','Sustain','Urgency']},async c=>{
    nested(c,sets.Logo,{Tone:'Ink',Size:'Small'},'SAC Logo');
    const top=await slot(c,'Top banner','4 Days Only | Extra 20% Off','Eyebrow',1080);top.textAlignHorizontal='CENTER';
    nested(c,sets.Composition,{Direction:'GraphicLed',Tone:'Ink'},'Composition');nested(c,sets.Grid,{Content:'Categories',Columns:'3'},'Grid');
  },async(c,p)=>{
    pad(c,48);ctx.bindSpacing(c,'itemSpacing',24);c.resize(1200,1000);c.counterAxisSizingMode='FIXED';c.primaryAxisSizingMode='AUTO';c.counterAxisAlignItems='CENTER';c.fills=[ctx.paint('surface/cream')];
    const hero=p.Section==='Hero';c.children[0].visible=hero;c.children[1].visible=hero;
    c.children[1].characters=p.Phase==='Launch'?'4 Days Only | Extra 20% Off':p.Phase==='Sustain'?'Extra 20% Off Ends Soon':'Extra 20% Off Ends Today';
    const comp=c.children[2],grid=c.children[3];comp.visible=hero;grid.visible=!hero;fit(comp,1104,920);
    setProps(grid,{Content:p.Section==='BrandGrid'?'Brands':p.Section==='ProductRecs'?'Products':'Categories',Columns:p.Section==='CategoryGrid'?'3':'2',Heading:p.Section==='BrandGrid'?'Extra 20% Off Top Brands':p.Section==='ProductRecs'?'Extra 20% Off Your Top Picks':'Shop By Category'});
    const message=comp.findOne(n=>n.name==='Message');setProps(message,{'Show urgency':p.Phase==='Urgency'});setProps(message.findOne(n=>n.name==='Urgency'),{Label:'Ends Today'});
  },'1200 px source email modules with content-driven height. Hero includes approved SAC logo, top banner, support, offer, coupon/date and CTA. Category/brand/Bluecore modules reuse complete grids. Phase changes visible messaging. Footer/legal is a reusable shell asset added by the email production system.',0,0);

  sets.SocialModule=await makeSet(ctx,page,'SC/v1/Channel/Social',{Format:['Square','Portrait','Story'],Direction:['PhotoLed','GraphicLed']},async c=>{
    nested(c,sets.Logo,{Tone:'Ink',Size:'Small'},'SAC Logo');nested(c,sets.Composition,{Direction:'PhotoLed',Tone:'Ink'},'Composition');
  },async(c,p)=>{
    const sizes={Square:[1080,1080],Portrait:[1080,1350],Story:[1080,1920]};fixed(c,...sizes[p.Format]);pad(c,p.Format==='Story'?64:48);c.counterAxisAlignItems='CENTER';c.primaryAxisAlignItems='CENTER';ctx.bindSpacing(c,'itemSpacing',32);c.fills=[ctx.paint('surface/cream')];
    const comp=c.children[1];setProps(comp,{Direction:p.Direction});fit(comp,984,p.Format==='Square'?840:p.Format==='Portrait'?1080:1300);
  },'Paid social 1:1, 4:5 and 9:16 with independent photo/graphic composition directions and approved SAC logo. Story center content keeps broad top/bottom safety space; validate against current platform UI before export.',0,0);

  sets.EmailSequence=await makeSet(ctx,page,'SC/v1/Channel/Email Sequence',{Send:['Launch','Sustain','EndsTomorrow','EndsToday','FinalHours']},async c=>{
    nested(c,sets.EmailModule,{Section:'Hero',Phase:'Launch'},'Hero');nested(c,sets.EmailModule,{Section:'CategoryGrid',Phase:'Launch'},'Module A',true);nested(c,sets.EmailModule,{Section:'BrandGrid',Phase:'Sustain'},'Module B');
  },async(c,p)=>{
    ctx.bindSpacing(c,'itemSpacing',0);const hero=c.children[0],a=c.children[1],b=c.children[2];
    const phase=p.Send==='Launch'?'Launch':p.Send==='Sustain'?'Sustain':'Urgency';setProps(hero,{Phase:phase});
    setProps(a,{Section:['Sustain','EndsToday','FinalHours'].includes(p.Send)?'ProductRecs':'CategoryGrid'});
    setProps(b,{Section:p.Send==='EndsToday'?'CategoryGrid':p.Send==='FinalHours'?'ProductRecs':'BrandGrid'});
    b.visible=p.Send!=='Launch';
    const labels={Launch:'4 Days Only | Extra 20% Off',Sustain:'Extra 20% Off Ends Soon',EndsTomorrow:'Extra 20% Off Ends Tomorrow',EndsToday:'Ends Tonight | Extra 20% Off',FinalHours:'Final Hours'};
    setProps(hero,{'Top banner':labels[p.Send]});
    const message=hero.findOne(n=>n.name==='Message');setProps(message,{'Show urgency':phase==='Urgency'});setProps(message.findOne(n=>n.name==='Urgency'),{Label:labels[p.Send]});
    if(p.Send==='Sustain')setProps(message.findOne(n=>n.name==='Support'),{Text:'Your top brands. Your next adventure. Extra savings on fall gear.'});
    if(p.Send==='FinalHours'){const grid=b.findOne(n=>n.name==='Grid');setProps(grid,{Heading:'Extra 20% Off Best Sellers'});}
  },'Five-send blueprint: Launch = hero + six categories; Sustain = hero + recommendations + four brands; EndsTomorrow = hero + categories + brands; EndsToday = hero + recommendations + categories; FinalHours = hero + top picks + best sellers. Content remains editable at every nested slot.',0,0);

  sets.TextLink=await makeSet(ctx,page,'SC/v1/Channel/Text Link',{Channel:['Affiliate','SocialCopy']},async c=>{
    await slot(c,'Copy','Extra 20% Off Select Fall Gear · Use Code CHILLY20 · October 2–5','Body/Site',720);
    await slot(c,'Destination','Campaign destination URL','Documentation/Body',720);
  },async(c,p)=>{pad(c,24);ctx.bindSpacing(c,'itemSpacing',16);c.fills=[ctx.paint('surface/cream')];},'Editable affiliate text link and paid-social copy/destination record. Text asset paired with the artwork; destination remains a brief input, never an invented URL.',0,0);

  return sets;
}

async function buildReview(ctx, page, sets) {
  let board=page.findOne(n=>n.name==='SAC / Library review');if(board)return board;
  const components=page.children.filter(n=>n.type==='COMPONENT_SET');
  board=ctx.layout(figma.createFrame(),{padding:48,gap:32,fill:'surface/cream'});board.name='SAC / Library review';board.resize(1560,1);board.counterAxisSizingMode='FIXED';board.x=8000;board.y=80;
  board.appendChild(await ctx.text('Title','SAC / DESIGN SYSTEM','Documentation/Title','Ink',1464));
  board.appendChild(await ctx.text('Subtitle','Bump library · v0.1 · Review all families together','Documentation/Heading','Ink',1464));
  board.appendChild(await ctx.text('Introduction','A reusable visual vocabulary: editable content, real photo geometry, original brand graphics and adaptable layout rules. These are system specimens. Campaign generation follows review.','Documentation/Body','Ink',1464));
  const sections=[['01 / PROMO & BRAND',components.filter(n=>/\/(Offer|Promo|Brand|Utility)\//.test(n.name))],['02 / IMAGERY & REPEATED CONTENT',components.filter(n=>/\/Image\/|\/Tile$|\/Badge$|\/Grid$/.test(n.name))],['03 / COMPOSITION & CHANNELS',components.filter(n=>/\/(Layout|Channel)\//.test(n.name))]];
  for(const [title,items]of sections){board.appendChild(await ctx.text('Section',title,'Documentation/Heading','Ink',1464));
    for(let offset=0;offset<items.length;offset+=3){const row=ctx.layout(figma.createFrame(),{direction:'HORIZONTAL',gap:24});row.name=title+' · row '+(offset/3+1);board.appendChild(row);
      for(const set of items.slice(offset,offset+3)){const card=ctx.layout(figma.createFrame(),{padding:24,gap:16,fill:'surface/cream'});card.name='Review / '+set.name;card.resize(472,600);card.primaryAxisSizingMode='FIXED';card.counterAxisSizingMode='FIXED';row.appendChild(card);card.strokes=[ctx.paint('graphic/ink')];card.strokeWeight=1;
        card.appendChild(await ctx.text('Family',set.name.replace('SC/v1/',''),'Documentation/Heading','Ink',424));
        card.appendChild(await ctx.text('Variant count',set.children.length+' variants · nested parts remain editable','Documentation/Label','Ink',424));
        const preview=ctx.layout(figma.createFrame(),{padding:16,fill:'surface/cream'});preview.name='Specimen';preview.resize(424,270);preview.primaryAxisSizingMode='FIXED';preview.counterAxisSizingMode='FIXED';preview.primaryAxisAlignItems='CENTER';preview.counterAxisAlignItems='CENTER';card.appendChild(preview);
        let master=set.children[0];if(set.name==='SC/v1/Layout/Composition')master=set.children.find(n=>n.variantProperties.Direction==='Collage'&&n.variantProperties.Tone==='Ink');
        const i=master.createInstance();preview.appendChild(i);i.rescale(Math.min(1,392/i.width,238/i.height));
        card.appendChild(await ctx.text('Usage',set.description.split('. ')[0]+'.','Documentation/Body','Ink',424));
      }
    }
  }
  board.appendChild(await ctx.text('Asset policy','Asset slots are explicit: use approved logos, product cutouts and merchandising/Bluecore imagery before export. The library does not invent product or brand assets.','Documentation/Body','Ink',1464));
  board.appendChild(await ctx.text('Next','Review → Code Connect mapping → Wrike-driven design iterations','Documentation/Heading','Ink',1464));
  return board;
}

async function validateRemaining(page) {
  const sets = page.findAll((node) => node.type === 'COMPONENT_SET' && node.name.startsWith('SC/v1/'));
  const components = sets.map((set) => ({
    id: set.id,
    name: set.name,
    key: set.key,
    variantCount: set.children.length,
    properties: Object.fromEntries(Object.entries(set.componentPropertyDefinitions || {}).map(([key, value]) => [key.split('#')[0], { type: value.type, defaultValue: value.defaultValue, variantOptions: value.variantOptions || undefined }]))
  }));
  const exposedInstances = page.findAll((node) => node.type === 'INSTANCE' && node.isExposedInstance).length;
  const textProps = components.reduce((total, item) => total + Object.values(item.properties).filter((prop) => prop.type === 'TEXT').length, 0);
  return { componentSetCount: components.length, exposedInstances, textProps, components };
}


async function anchorOfferEmphasis(){
const lock=await figma.getNodeByIdAsync('172:2533'),g=await figma.getNodeByIdAsync('163:1711');let key=Object.keys(lock.componentPropertyDefinitions).find(k=>k.startsWith('Show emphasis#'));if(!key)key=lock.addComponentProperty('Show emphasis','BOOLEAN',false);const ids=[];for(const c of lock.children){const row=c.children.find(n=>n.name==='Offer Row'),amount=row.findOne(n=>n.name==='Amount');let ring=row.children.find(n=>n.name==='Offer emphasis');if(!ring){ring=g.createInstance();ring.name='Offer emphasis';row.appendChild(ring);ring.layoutPositioning='ABSOLUTE';ring.rescale(amount.width*1.3/ring.width);}ring.x=amount.x+(amount.width-ring.width)/2;ring.y=amount.y+(amount.height-ring.height)/2;ring.componentPropertyReferences={visible:key};ids.push(ring.id);}const composition=await figma.getNodeByIdAsync('172:4406');for(const c of composition.children){c.children.find(n=>n.name==='Emphasis').visible=false;const offer=c.children.find(n=>n.name==='Message').findOne(n=>n.name==='Offer');offer.setProperties({[key]:c.variantProperties.Direction==='GraphicLed'});ids.push(c.id);}return {mutatedNodeIds:ids,emphasisProperty:key};

}

async function polishLibrary(ctx,page){
 const sets=page.children.filter(n=>n.type==='COMPONENT_SET');
 const get=name=>sets.find(s=>s.name==='SC/v1/'+name);
 const message=get('Promo/Message');
 for(const c of message.children){const offer=c.findOne(n=>n.name==='Offer');offer.counterAxisAlignItems=c.variantProperties.Align==='Center'?'CENTER':'MIN';}
 const tile=get('Tile');for(const c of tile.children){const kind=c.variantProperties.Kind;c.findOne(n=>n.name==='Label').characters=kind==='Brand'?'Brand name':kind==='Product'?'Product name':'Camp Gear';}
 const email=get('Channel/Email Module');if(email)for(const c of email.children){const grid=c.findOne(n=>n.name==='Grid');const section=c.variantProperties.Section;setProps(grid,{Heading:section==='BrandGrid'?'Extra 20% Off Top Brands':section==='ProductRecs'?'Extra 20% Off Your Top Picks':'Shop By Category'});}
 const sequence=get('Channel/Email Sequence');
 if(sequence){const key=Object.keys(sequence.componentPropertyDefinitions).find(k=>k.startsWith('Show Module B#'));for(const c of sequence.children){const b=c.children.find(n=>n.name==='Module B');b.componentPropertyReferences={};b.visible=c.variantProperties.Send!=='Launch';}if(key)sequence.deleteComponentProperty(key);}
 const composition=get('Layout/Composition');
 for(const c of composition.children){
   const v=c.variantProperties;const msg=c.findOne(n=>n.name==='Message'),win=c.findOne(n=>n.name==='Image');
   if(v.Direction==='PhotoLed'){
     win.resize(1000,330);const photo=win.findOne(n=>n.name==='Photo');photo.resize(1000,330);photo.findOne(n=>n.name==='Image Fill').resize(1000,330);photo.findOne(n=>n.name==='Contrast overlay').resize(1000,330);c.insertChild(0,win);
   }
   if(v.Direction==='Collage'){
     const stepped=await figma.getNodeByIdAsync('163:1998');win.swapComponent(stepped.children.find(n=>n.variantProperties.Outline==='Green'));win.rescale(480/win.width);win.name='Image';
   }
   const bounds=n=>{let x=0,y=0;const w=n.width,h=n.height;while(n&&n.id!==c.id){x+=n.x;y+=n.y;n=n.parent;}return {x,y,w,h};};
   const ring=c.findOne(n=>n.name==='Emphasis'),amount=bounds(msg.findOne(n=>n.name==='Amount'));ring.x=amount.x+(amount.w-ring.width)/2;ring.y=amount.y+(amount.h-ring.height)/2;
   const pointer=c.findOne(n=>n.name==='Pointer'),action=bounds(msg.findOne(n=>n.name==='CTA'));pointer.x=Math.min(1060,action.x+action.w+16);pointer.y=Math.max(48,action.y-pointer.height+28);
 }
 // Reflow only authored variant sets; leave original/reference pages untouched.
 let y=180;
 for(const s of sets){const cols=Math.min(3,s.children.length);const w=Math.max(...s.children.map(c=>c.width))+80;const h=Math.max(...s.children.map(c=>c.height))+96;s.children.forEach((c,i)=>{c.x=32+(i%cols)*w;c.y=64+Math.floor(i/cols)*h;});s.resizeWithoutConstraints(cols*w+32,Math.ceil(s.children.length/cols)*h+64);s.x=80;s.y=y;y+=s.height+180;}
 await anchorOfferEmphasis();
 return sets.map(s=>s.id);
}

async function auditLibrary(ctx,page){
 const sets=page.children.filter(n=>n.type==='COMPONENT_SET');const edits=[],overflow=[],grids=[];
 for(const s of sets){
  const test=s.children[0].createInstance();test.name='Temporary property verification';
  try{let textChecked=0;for(const [key,p]of Object.entries(test.componentProperties)){if(p.type==='TEXT'){test.setProperties({[key]:'Editable test'});textChecked++;}}
   const edited=test.findAll(n=>n.type==='TEXT'&&n.characters==='Editable test').length;
   edits.push({family:s.name,textProperties:textChecked,editedTextLayers:edited,pass:!textChecked||edited>0});
  }catch(e){edits.push({family:s.name,pass:false,error:String(e)});}finally{test.remove();}
  for(const c of s.children){
    if(s.name==='SC/v1/Grid'){const rows=c.findOne(n=>n.name==='Tile Rows');const count=rows.children.reduce((sum,r)=>sum+r.children.filter(n=>n.type==='INSTANCE').length,0);grids.push({variant:c.name,count,expected:c.variantProperties.Content==='Categories'?6:4});}
    for(const n of c.children){if(!n.visible||n.layoutPositioning==='ABSOLUTE')continue;if(n.x<-1||n.y<-1||n.x+n.width>c.width+1||n.y+n.height>c.height+1)overflow.push({family:s.name,variant:c.name,child:n.name,id:n.id,parent:[c.width,c.height],bounds:[n.x,n.y,n.width,n.height]});}
  }
 }
 const seq=sets.find(s=>s.name==='SC/v1/Channel/Email Sequence');
 const expected={Launch:['Hero','CategoryGrid'],Sustain:['Hero','ProductRecs','BrandGrid'],EndsTomorrow:['Hero','CategoryGrid','BrandGrid'],EndsToday:['Hero','ProductRecs','CategoryGrid'],FinalHours:['Hero','ProductRecs','ProductRecs']};
 const sequences=seq.children.map(c=>{const actual=c.children.filter(n=>n.visible).map(n=>n.componentProperties.Section.value);return {send:c.variantProperties.Send,actual,pass:JSON.stringify(actual)===JSON.stringify(expected[c.variantProperties.Send])};});
 const names=sets.map(s=>s.name);
 return {setCount:sets.length,variantCount:sets.reduce((n,s)=>n+s.children.length,0),duplicateNames:names.filter((n,i)=>names.indexOf(n)!==i),edits,grids,sequences,overflow,passed:sequences.every(s=>s.pass)&&edits.every(e=>e.pass)&&grids.every(g=>g.count===g.expected)&&overflow.length===0};
}

figma.showUI(`<style>body{font:14px system-ui;padding:18px;background:#f9f5ec;color:#171717}button{padding:12px 20px;background:#171717;color:white;border:0;border-radius:4px}pre{white-space:pre-wrap;font:12px monospace}</style><h2>SAC design system builder</h2><button id="next">Build next family</button><pre id="status">Ready</pre><script>document.getElementById('next').onclick=()=>parent.postMessage({pluginMessage:{type:'next'}},'*');onmessage=e=>document.getElementById('status').textContent=JSON.stringify(e.data.pluginMessage,null,2)</script>`, {width:520,height:500});
let busy=false;
async function runNext(msg) {
 if(msg.type!=='next'||busy) return;
 busy=true;figma.ui.postMessage({status:'Building next component family…'});
 try{
  const ctx=await sacContext(figma);ctx.singleStep=true;
  const page=await figma.getNodeByIdAsync('170:2370');
  await figma.setCurrentPageAsync(page);
  for(const id of ['170:2371', '170:2372', '170:2373', '170:2374', '170:2375', '170:2376', '170:2377', '170:2378', '170:2379', '170:2380', '170:2381', '170:2382', '170:2383', '170:2384', '170:2385', '170:2386', '170:2387', '170:2388', '170:2389', '170:2390', '170:2391', '172:2534', '172:2564']){const n=await figma.getNodeByIdAsync(id);if(n&&!n.removed&&n.parent&&n.parent.id===page.id)n.remove();}
  figma.ui.postMessage({status:'Loading existing library'});
  const allSets=await scanComponentSets(figma,page);

  const copy=allSets.find(n=>n.name==='SC/v1/Offer/Copy');
  if(copy) for(const c of copy.children){const t=c.children[0];if(['Prefix','Suffix'].includes(c.variantProperties.Role)){t.textAutoResize='WIDTH_AND_HEIGHT';c.primaryAxisSizingMode='AUTO';c.counterAxisSizingMode='AUTO';}}

  await buildRemaining(ctx,page,allSets);
  await polishLibrary(ctx,page);
  const audit=await auditLibrary(ctx,page);
  const review=await buildReview(ctx,page,Object.fromEntries(page.children.filter(n=>n.type==='COMPONENT_SET').map(n=>[n.name,n])));
  figma.ui.postMessage({complete:true,reviewId:review.id,audit,validation:await validateRemaining(page)});
 }catch(e){figma.ui.postMessage(e.builtSet?e:{error:String(e),stack:e.stack});if(e.builtSet)setTimeout(()=>runNext({type:'next'}),500);}
 busy=false;
};

figma.ui.onmessage=runNext;
runNext({type:"next"});
