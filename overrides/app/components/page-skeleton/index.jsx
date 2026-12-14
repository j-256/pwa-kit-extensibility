// SPDX-License-Identifier: BSD-3-Clause

import React from 'react'
import {Skeleton} from '@salesforce/retail-react-app/app/components/shared/ui'

const PageSkeleton = (props) => <Skeleton height="75vh" width="100%" aria-busy="true" {...props} />

export default PageSkeleton
