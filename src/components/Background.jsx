import React from 'react'

function Background() {
    return (
        <div>
            {/* <!-- Background Elements --> */}
            <div className="absolute inset-0 -z-10 h-full w-full overflow-hidden">
                <div className="absolute inset-0 bg-white bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px]"></div>
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[310px] w-[310px] rounded-full bg-green-400 opacity-20 blur-[100px]"></div>
            </div>
        </div>
    )
}

export default Background
